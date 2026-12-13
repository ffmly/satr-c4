const $=id=>document.getElementById(id)
const icons={grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',chart:'M4 3v18h17M9 16v-5m5 5V5m5 11V8',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',plus:'M12 5v14M5 12h14',doc:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5',pen:'M4 16L17 3l4 4L8 20l-5 1z',trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3',eye:'M3 3l18 18M3 12q7-14 18 0M3 12q6 10 14 4',shield:'M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 11l3 3 5-5',copy:'M8 8h12v13H8zM4 16V3h11',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',scan:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5m0-4h18',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.5'}
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[el.dataset.i]+'"/></svg>'))
let raw='',manual=[],result
const sample=$('sample'),src=$('src'),dest=$('dest'),dialog=$('dialog'),input=$('input')
samples.forEach(([name],i)=>sample.add(new Option(name,i)))
sample.add(new Option('Custom document','custom',false,false));sample.lastChild.disabled=true
function render(){
 result=scan(raw,$('mode').value,manual,kept)
 let {hits,unique}=result,pos=0,counts={}
 src.replaceChildren();dest.replaceChildren()
 for(let el of [src,dest]){el.lang=/^[^a-zA-Z]*[\u0600-\u06ff]/.test(raw)?'ar':'fr';el.dir=el.lang==='ar'?'rtl':'ltr'}
 for(let h of hits){
 counts[h.t]=(counts[h.t]||0)+1
 for(let el of [src,dest]){
 let m=document.createElement('mark');m.className=h.t;m.title=types[h.t]+' · '+h.why
 m.textContent=el===src?raw.slice(h.a,h.b):h.token
 m.onclick=()=>{
  if(!getSelection().isCollapsed)return
  $('log').open=true
  const btn=$('items').querySelectorAll('button')[hits.indexOf(h)]
  btn.focus()
  for(let e of [src,dest])e.querySelectorAll('mark')[hits.indexOf(h)].classList.add('focused')
  btn.onblur=()=>document.querySelectorAll('mark.focused').forEach(x=>x.classList.remove('focused'))
 }
 el.append(raw.slice(pos,h.a),m)
 }
 pos=h.b
 }
 for(let el of [src,dest])el.append(raw.slice(pos)||(!raw?'Start with a new document or choose an example.':''))
 $('count').textContent=raw.length+' characters'
 $('stats').textContent=hits.length+' detections · '+unique+' unique'
 $('repeats').textContent=(hits.length-unique)+((hits.length-unique)===1?' repeated mention':' repeated mentions')
 $('legend').innerHTML=Object.entries(counts).map(([t,n])=>'<span class="tag '+t+'">'+types[t]+'<b>'+n+'</b></span>').join('')||'No matches. Check the document manually.'
 $('log').hidden=!hits.length
 $('items').innerHTML='<table><tr><th>Token</th><th>Source offset</th><th>Reason</th><th>Correction</th></tr>'+hits.map(h=>'<tr><td>'+h.token+'</td><td>'+h.a+'–'+h.b+'</td><td>'+h.why+'</td><td><button class=mini>'+(h.t==='MANUAL'?'Remove mask':'Keep visible')+'</button></td></tr>').join('')+'</table>'
 $('items').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  let h=hits[i]
  snapshot()
  if(h.t==='MANUAL')manual=manual.filter(m=>m.a>=h.b||m.b<=h.a)
  else kept.add(position(h))
  render()
 })
 updateReview(counts)
 for(let id of ['copy','save','mask'])$(id).disabled=!raw
}
function loadDoc(s){raw=s;resetReview();render();src.scrollTop=dest.scrollTop=0}
sample.onchange=()=>loadDoc(parse(samples[+sample.value][1]).raw)
sample.onchange()
$('mode').onchange=()=>{kept.clear();historyStack=[];render()}
$('clear').onclick=()=>{sample.value='custom';loadDoc('')}
$('paste').onclick=()=>{input.value='';dialog.showModal();input.focus()}
$('edit').onclick=()=>{input.value=raw;dialog.showModal();input.focus()}
$('cancel').onclick=()=>dialog.close()
dialog.onclose=()=>{importId++;input.value='';$('file').value='';$('form').querySelector('.primary').disabled=false;$('importInfo').textContent='Or paste the document below.'}
$('file').onchange=e=>importText(e.target.files[0])
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();importText(e.dataTransfer.files[0])}
$('undo').onclick=()=>{let state=historyStack.pop();manual=state.manual;kept=state.kept;render()}
$('restore').onclick=()=>{snapshot();manual=[];kept.clear();render()}
$('form').onsubmit=e=>{e.preventDefault();if(!input.value.trim()||input.value.length>12000)return alert('Enter 1–12,000 characters.');sample.value='custom';loadDoc(input.value.replace(/[\u200B\u202A-\u202E\u2066-\u2069\uFEFF]/g,''));dialog.close()}
$('mask').onmousedown=e=>e.preventDefault()
$('mask').onclick=()=>{
 let sel=getSelection(),v=sel.toString().trim()
 if(!v||!src.contains(sel.anchorNode)||!src.contains(sel.focusNode))return alert('Select missed text in Original text first.')
 let n=0
 for(let a=raw.indexOf(v);a>=0;a=raw.indexOf(v,a+v.length)){
 let b=a+v.length
 if(!result.hits.some(h=>a<h.b&&b>h.a)){if(!n)snapshot();kept.delete(a+':'+b);manual.push({a,b});n++}
 }
 if(!n)return alert('Select text outside an existing highlight.')
 render()
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(result.out);let b=$('copy').lastChild;b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)}catch{alert('Clipboard unavailable. Use Export instead.')}}
$('save').onclick=()=>download(result.out,'satr-protected.txt')
function pct(a,b){return b?(100*a/b).toFixed(1)+'%':'—'}
function metrics([tp,fp,fn]){return [tp,fp,fn,pct(tp,tp+fp),pct(tp,tp+fn)]}
function table(head,rows){return '<div class=scroll><table><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</table></div>'}
function evaluate(){
 let b=bench('balanced'),n=test.length*2
 $('benchmark').innerHTML='<div class="row intro"><div><h1>Privacy benchmark</h1><p>18 fictional banking cases · 30 labelled spans · French and Arabic</p></div><button class=primary id=run>Run again</button></div><article class=panel><h3>What survives masking?</h3>'+table(['Method','Correct','Extra','Missed','Precision','Recall','Task score'],[['Original text','—','—','—','—','—',b.before+'/'+n],...['rules','balanced','strict'].map((m,j)=>{let r=bench(m);return [['Rules only','Balanced','Strict'][j],...metrics(r.total),r.after+'/'+n]})])+'<p>One point for identifying the operation and one for extracting its DZD amount in each case. The same local keyword and amount extractor runs before and after masking. Strict mode hides amounts, even when the operation stays clear.</p></article><article class=panel><h3>Balanced results by type</h3>'+table(['Type','Correct','Extra','Missed','Precision','Recall'],Object.entries(b.rows).map(([t,r])=>[types[t],...metrics(r)]))+'<p>Exact span and type must match. Precision counts correct detections among all predictions. Recall counts correct detections among all labels. A dash means no denominator.</p></article><article class=panel><h3>Inspect the errors</h3><p>Open a case to review it and mask a missed name manually.</p>'+b.errors.map(([e,s],j)=>'<div class=row style="margin-top:18px"><div><strong>'+e+'</strong><p dir=auto>'+s+'</p></div><button class=mini id=case'+j+'>Review case</button></div>').join('')+'</article><p class=note>Built-in synthetic evaluation v1 · December 2026. These small development results cannot predict performance on customer records. The name model learns from separate generated phrases and shares some vocabulary with this test set.</p>'
 $('run').onclick=()=>{evaluate();$('run').textContent='Completed ✓'}
 b.errors.forEach(([,s],j)=>$('case'+j).onclick=()=>{sample.value='custom';$('mode').value='balanced';loadDoc(s);page(false)})
}
function page(ev){cleanVault();$('vault').hidden=true;$('security').classList.remove('active');$('workspace').hidden=ev;$('benchmark').hidden=!ev;$('ws').classList.toggle('active',!ev);$('ev').classList.toggle('active',ev);if(ev)evaluate();window.scrollTo(0,0)}
$('ws').onclick=()=>page(false);$('ev').onclick=()=>page(true)

