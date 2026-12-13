let chain=[],revision=0,idleTimer
const utf=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
function unhex(s,n){
 if(typeof s!=='string'||!s.length||s.length%2||n&&s.length!==2*n||!/^[0-9a-f]+$/.test(s))throw Error()
 return Uint8Array.from(s.match(/../g),v=>parseInt(v,16))
}
const random=n=>crypto.getRandomValues(new Uint8Array(n))
async function sha(s){return hex(await crypto.subtle.digest('SHA-256',utf.encode(s)))}
async function key(pass,salt){
 const base=await crypto.subtle.importKey('raw',utf.encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const genesis='0'.repeat(64)
const digest=(index,prev,salt,commit,nonce)=>sha(JSON.stringify(['Satr-v2',index,prev,salt,commit,nonce]))
async function mine(text,blocks,rev){
 let salt=hex(random(16)),commit=await sha(salt+text),prev=blocks.at(-1)?.hash||genesis
 for(let nonce=0;nonce<100000;nonce++){
  if(rev!==revision)throw Error()
  let hash=await digest(blocks.length,prev,salt,commit,nonce)
  if(hash.startsWith('00'))return {prev,salt,commit,nonce,hash}
 }
 throw Error()
}
async function validate({text,blocks},trusted){
 if(typeof text!=='string'||!text||text.length>150000||!Array.isArray(blocks)||!blocks.length||blocks.length>128)throw Error()
 let prev=genesis
 for(let [i,b] of blocks.entries()){
  unhex(b.salt,16);unhex(b.commit,32)
  if(b.prev!==prev||!Number.isSafeInteger(b.nonce)||b.nonce<0||b.nonce>=100000||b.hash!==await digest(i,prev,b.salt,b.commit,b.nonce)||!b.hash.startsWith('00'))throw Error()
  prev=b.hash
 }
 const last=blocks.at(-1)
 if(last.commit!==await sha(last.salt+text)||trusted&&trusted!==prev)throw Error()
 return prev
}
const params=iv=>({name:'AES-GCM',iv,additionalData:utf.encode('SATR2'),tagLength:128})
async function pack(text,blocks,pass){
 const salt=random(16),iv=random(12)
 const data=await crypto.subtle.encrypt(params(iv),await key(pass,salt),utf.encode(JSON.stringify({text,blocks})))
 return ['SATR2',hex(salt),hex(iv),hex(data)].join('.')
}
async function unpack(s,pass,trusted){
 const parts=s.split('.')
 if(parts.length!==4||parts[0]!=='SATR2')throw Error()
 let decoded=await crypto.subtle.decrypt(params(unhex(parts[2],12)),await key(pass,unhex(parts[1],16)),unhex(parts[3]))
 const payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded))
 await validate(payload,trusted)
 return payload
}
function feedback(s,error=false){$('feedback').textContent=s;$('feedback').className=error?'err':'';for(let id of ['sealStatus','verifyStatus'])$(id).textContent=''}
function notifyAt(id,s,err=false){feedback(s,err);$(id).textContent=s;$(id).style.color=err?'#a02a35':'#08644f'}
function showChain(blocks){
 $('blocks').replaceChildren()
 blocks.forEach((b,i)=>{let el=document.createElement('div');el.textContent='Block '+(i+1)+' · '+b.hash.slice(0,10)+'…';$('blocks').append(el)})
 $('blocks').scrollLeft=$('blocks').scrollWidth
 $('receipt').hidden=!blocks.length
 $('headHash').textContent=blocks.at(-1)?.hash||''
}
function hidePlain(){ $('opened').textContent='';$('opened').hidden=$('hideText').hidden=true }
function cleanVault(){
 revision++;hidePlain()
 for(let id of ['packet','trusted','unlockKey','keyA','keyB'])$(id).value=''
 $('reviewed').checked=false;$('preview').textContent=''
 $('seal').disabled=$('verify').disabled=false
 showChain(chain);feedback(chain.length?'Current session chain':'Seal a document to create the first block.')
}
function forget(){
 chain=[];cleanVault();dialog.close();input.value='';$('file').value='';sample.value='custom';loadDoc('');page(false)
}
let deadline=0
document.addEventListener('visibilitychange',()=>{if(document.hidden){hidePlain();for(let id of ['keyA','keyB','unlockKey'])$(id).value=''}else if(Date.now()>deadline)forget()})
function clockReset(){deadline=Date.now()+600000;clearTimeout(idleTimer);idleTimer=setTimeout(forget,600000)}
for(let event of ['pointerdown','keydown','input','wheel'])document.addEventListener(event,clockReset,{passive:true})
clockReset()
$('clear').onclick=forget
$('hideText').onclick=hidePlain
for(let id of ['packet','trusted','unlockKey'])$(id).oninput=()=>{hidePlain();$('verifyStatus').textContent=''}
$('security').onclick=()=>{
 page(false);$('workspace').hidden=true;$('vault').hidden=false
 $('ws').classList.remove('active');$('security').classList.add('active')
 $('preview').textContent=result.out||'No text loaded. Open a document in Workspace first.'
 $('seal').disabled=!raw
}
$('back').onclick=()=>page(false)
$('saveHead').onclick=()=>download($('headHash').textContent,'satr-block-hash.txt')
$('seal').onclick=async()=>{
 const pass=$('keyA').value,rev=revision,text=result.out
 if(!text||!$('reviewed').checked)return notifyAt('sealStatus','Review the text and check the box first.',true)
 if(pass.trim().length<14||pass!==$('keyB').value)return notifyAt('sealStatus','Enter matching passphrases of at least 14 characters.',true)
 if(chain.length>=128)return notifyAt('sealStatus','Session full. Save the hash and clear the workspace.',true)
 $('keyA').value=$('keyB').value='';$('seal').disabled=$('verify').disabled=true
 notifyAt('sealStatus','Computing proof and encrypting…')
 try{
  const next=[...chain,await mine(text,chain,rev)]
  const file=await pack(text,next,pass)
  if(rev!==revision)return
  download(file,'protected-'+next.length+'.satr');chain=next;showChain(chain)
  $('reviewed').checked=false;notifyAt('sealStatus','Encrypted file created. Save the block hash below separately.')
 }catch{if(rev===revision)notifyAt('sealStatus','Encryption failed. Use a current browser on HTTPS.',true)}
 finally{if(rev===revision)$('seal').disabled=$('verify').disabled=false}
}
$('verify').onclick=async()=>{
 hidePlain()
 const f=$('packet').files[0],pass=$('unlockKey').value,trusted=$('trusted').value.trim().toLowerCase(),rev=revision
 if(!f||f.size>1500000||!pass)return notifyAt('verifyStatus','Choose a .satr file up to 1.5 MB and enter its passphrase.',true)
 $('unlockKey').value='';$('verify').disabled=$('seal').disabled=true
 notifyAt('verifyStatus','Verifying…')
 try{
  let data=await unpack(await f.text(),pass,trusted)
  if(rev!==revision||f!==$('packet').files[0]||trusted!==$('trusted').value.trim().toLowerCase())return
  showChain(data.blocks);$('opened').textContent=data.text;$('opened').hidden=$('hideText').hidden=false
  notifyAt('verifyStatus','File authenticated. All '+data.blocks.length+' block(s) verified. '+(trusted?'Trusted hash matched.':'No independent hash supplied.'))
 }catch{if(rev===revision)notifyAt('verifyStatus','Verification failed. Check the file, passphrase and trusted hash.',true)}
 finally{if(rev===revision){$('verify').disabled=false;$('seal').disabled=!raw}}
}
$('quality').onclick=async()=>{
 const button=$('quality'),out=$('qualityResult'),rows=[]
 button.disabled=true;out.textContent='Testing synthetic data on this device…'
 const run=async(name,test)=>{
  try{rows.push([name,await test()?'Pass':'Fail'])}catch{rows.push([name,'Fail'])}
 }
 const t='Contact test@example.test et test@example.test'
 await run('Functional suitability · Consistent tokens',()=>scan(t).out==='Contact [EMAIL_1] et [EMAIL_1]')
 await run('Functional suitability · 36 utility points',()=>bench('balanced').after===36)
 await run('Reliability · Damaged Word file rejected',async()=>{try{await readWord(new Blob(['bad']))}catch{return true}return false})
 await run('Interaction capability · Review correction can be reversed',()=>{
  const a=scan(t).out
  return scan(t,'balanced',[],new Set(['8:25'])).out!==a&&scan(t).out===a
 })
 await run('Security · Tampered ciphertext rejected',async()=>{
  const msg='Fictional',pass=hex(random(24)),blocks=[await mine(msg,[],revision)]
  const sealed=await pack(msg,blocks,pass)
  if((await unpack(sealed,pass,blocks[0].hash)).text!==msg)return false
  try{await unpack(sealed.slice(0,-1)+(sealed.endsWith('a')?'b':'a'),pass,'')}catch{return true}
  return false
 })
 await run('Security · Broken chain rejected',async()=>{
  const b=await mine('Test',[],revision)
  await validate({blocks:[b],text:'Test'},b.hash)
  b.prev='1'.repeat(64)
  try{await validate({blocks:[b],text:'Test'},'')}catch{return true}
  return false
 })
 out.innerHTML=table(['Local test',rows.filter(x=>x[1]==='Pass').length+' / '+rows.length+' passed'],rows)
 button.disabled=false
}
window.addEventListener('pagehide',forget)
