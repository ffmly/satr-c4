const $=id=>document.getElementById(id),desk=window.satrDesktop,area=$('text')
let pending=0,reviewing=0,job=0
function clear(){
 job++;reviewing=0;area.value='';$('file').value='';$('output').hidden=true
 $('msg').textContent='';$('title').textContent='Review text';$('counts').textContent='Use fictional data only · بيانات تجريبية فقط'
}
function render(r,id=0){
 clear();reviewing=id;area.value=r.out
 $('title').textContent='Review proposed text';$('counts').textContent=summary(r)
 $('output').hidden=false;$('apply').textContent=id?'Approve replacement · موافق':'Copy reviewed text'
 $('msg').textContent='Check for remaining sensitive details before approving.'
}
$('clear').onclick=clear
$('scan').onclick=()=>{try{render(guardScan(area.value),reviewing)}catch(e){$('msg').textContent=e.message}}
$('pick').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return
 clear();const id=job
 try{const r=await inspectFile(f);if(id===job)render(r)}
 catch(e){if(id===job)$('msg').textContent=e.message}
}
$('save').onclick=()=>{if(area.value.trim())saveCopy(area.value)}
$('apply').onclick=async()=>{
 if(!area.value.trim())return
 try{
  if(desk){
   const ok=await desk.copy(area.value,reviewing)
   if(!ok){$('msg').textContent='Clipboard changed. Nothing replaced. Review the latest alert.';return}
  }else await navigator.clipboard.writeText(area.value)
  clear();$('msg').textContent='Reviewed text copied · تم النسخ'
 }catch{$('msg').textContent='Copy failed. Select the text and copy manually.'}
}
if(desk){
 $('status').textContent='Clipboard monitoring active · المراقبة شغّالة'
 $('scope').textContent='New plain text is checked locally while this app is open, even minimized. Changes require approval. Close to quit. Install the browser extension to pause chat uploads.'
 desk.onAlert(data=>{
  if(reviewing)clear()
  pending=data?.id||0;$('notice').hidden=!pending
  if(!pending)return
  $('warn').textContent=data.valid?'Sensitive clipboard · بيانات حساسة':'Clipboard not checked'
  $('reason').textContent=data.message
  $('inspect').hidden=!data.valid
 })
 $('inspect').onclick=async()=>{
  const id=pending,r=await desk.review(id)
  if(r&&id===pending){render(r,id);$('notice').hidden=true}
 }
 $('dismiss').onclick=()=>{desk.dismiss(pending);$('notice').hidden=true}
}
let timeout
function reset(){clearTimeout(timeout);timeout=setTimeout(clear,300000)}
for(const e of ['input','pointerdown','keydown'])document.addEventListener(e,reset)
reset()
