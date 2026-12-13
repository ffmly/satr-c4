const guardScan=value=>{
 const s=value.replace(/[\u200B\u202A-\u202E\u2066-\u2069\uFEFF]/g,'')
 if(!s.trim()||s.length>12000)throw Error('Use 1–12,000 characters. Paste smaller sections separately.')
 return scan(s)
}
async function inspectFile(file){
 const doc=/\.docx$/i.test(file.name)
 if(!doc&&!/\.txt$/i.test(file.name))throw Error('Only TXT and DOCX body text can be checked. Scans, images and PDFs are unsupported.')
 if(file.size>(doc?5000000:48000))throw Error('Limit exceeded. TXT ≤ 48 KB, DOCX ≤ 5 MB.')
 let s
 try{s=doc?await readWord(file):new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
 catch{throw Error('File unreadable. Paste the fictional text instead.')}
 return guardScan(s)
}
function summary(r){
 const counts={}
 for(const h of r.hits)counts[h.t]=(counts[h.t]||0)+1
 return Object.entries(counts).map(([k,v])=>types[k]+' × '+v).join('  ·  ')||'No matches. Check for missed data.'
}
function saveCopy(s){
 const url=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='satr-protected.txt';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
