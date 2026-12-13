let kept=new Set(),historyStack=[]
const position=h=>h.a+':'+h.b
function snapshot(){
 historyStack.push({manual:manual.slice(),kept:new Set(kept)})
 if(historyStack.length>40)historyStack.shift()
}
function fields(text){
 const d=digits(text)
 const op=/virement|تحويل/i.test(d)?'Transfer':/retrait|سحب/i.test(d)?'Withdrawal':/dépôt|إيداع/i.test(d)?'Deposit':''
 const value=d.match(/(\d[\d ]*)\s*(?:DA\b|DZD\b|دج)/i)?.[1].replace(/ /g,'')
 return [op,value?value+' DZD':'']
}
function updateReview(counts){
 const original=fields(raw),after=fields(result.out)
 const states=original.map((v,i)=>!v?'No match':v===after[i]?'Preserved':'Changed')
 $('utility').hidden=!raw
 $('compare').replaceChildren()
 for(let i=0;i<2;i++){
  const block=document.createElement('div'),label=document.createElement('small'),line=document.createElement('strong'),status=document.createElement('span')
  label.textContent=['Operation','First DZD amount'][i]
  line.textContent=(original[i]||'—')+' → '+(after[i]||'—')
  status.textContent=states[i];status.className='pill '+(states[i]==='Preserved'?'':'warning')
  block.append(label,line,status);$('compare').append(block)
 }
 $('undo').disabled=!historyStack.length
 $('restore').disabled=!kept.size&&!manual.length
 $('notice').textContent=kept.size?kept.size+' detected span(s) left visible by reviewer. Check before sharing.':''
 $('notice').hidden=!kept.size
 $('report').onclick=()=>{
  let report={version:'Satr C4 2.0',mode:$('mode').value,maskedByType:counts,distinctTokens:result.unique,keptByReviewer:kept.size,operation:states[0],amount:states[1]}
  download(JSON.stringify(report,null,2),'satr-review.json')
 }
}
function download(content,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function resetReview(){manual=[];kept.clear();historyStack=[]}
