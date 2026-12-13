// Read only the main Word document part. Never resolve embedded relationships.
async function readWord(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer)
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
 const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)
 let end=bytes.length-22
 while(end>=0&&end>=bytes.length-65557&&u32(end)!==0x06054b50)end--
 if(end<0||u32(end)!==0x06054b50||u16(end+10)>2000)throw Error()
 let pos=u32(end+16)
 for(let i=0;i<u16(end+10);i++){
  if(u32(pos)!==0x02014b50)throw Error()
  let nameLen=u16(pos+28)
  if(decode(bytes.slice(pos+46,pos+46+nameLen))==='word/document.xml'){
   const offset=u32(pos+42),size=u32(pos+20),method=u16(pos+10)
   if(u32(offset)!==0x04034b50||u16(pos+8)&1||![0,8].includes(method)||u32(pos+24)>2000000)throw Error()
   let start=offset+30+u16(offset+26)+u16(offset+28)
   if(start+size>bytes.length)throw Error()
   let data=bytes.slice(start,start+size)
   if(method===8){
    const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
    let chunks=[],length=0
    while(true){
     const {value,done}=await reader.read()
     if(done)break
     length+=value.length
     if(length>2000000){await reader.cancel();throw Error()}
     chunks.push(value)
    }
    data=new Uint8Array(await new Blob(chunks).arrayBuffer())
   }
   if(data.length!==u32(pos+24))throw Error()
   let crc=0xffffffff
   for(let byte of data){
    crc^=byte
    for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
   }
   if((~crc>>>0)!==u32(pos+16))throw Error()
   const xml=decode(data)
   if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error()
   const doc=new DOMParser().parseFromString(xml,'application/xml')
   if(doc.querySelector('parsererror')||doc.documentElement.localName!=='document')throw Error()
   const ns=doc.documentElement.namespaceURI
   const lines=[]
   for(const node of doc.getElementsByTagNameNS(ns,'*')){
    if(node.localName==='p')lines.push('\n')
    if(node.localName==='t')lines.push(node.textContent)
    if(['br','cr','tab'].includes(node.localName))lines.push(node.localName==='tab'?'\t':'\n')
   }
   return lines.join('').trim()
  }
  pos+=46+nameLen+u16(pos+30)+u16(pos+32)
 }
 throw Error()
}
let importId=0
async function importText(f){
 if(!f)return
 const request=++importId,info=$('importInfo'),submit=$('form').querySelector('.primary')
 submit.disabled=true;info.textContent='Reading locally…'
 try{
  const word=/\.docx$/i.test(f.name)
  if(!word&&!/\.txt$/i.test(f.name))throw Error('Choose a .docx or .txt file.')
  if(f.size>(word?5000000:48000))throw Error('File too large. Use a smaller document.')
  const content=word?await readWord(f):new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
  if(request!==importId)return
  if(!content.trim()||content.length>12000)throw Error('Choose a file with 1–12,000 text characters.')
  input.value=content
  info.textContent=content.length+' characters loaded. '+(word?'Check the extracted body text. Images, headers and footers are omitted.':'Review the text below.')
 }catch(e){
  if(request===importId){input.value='';info.textContent=e.constructor===Error&&e.message?e.message:'Could not read this file. Try a standard Word DOCX or paste the text.'}
 }finally{if(request===importId)submit.disabled=false}
}
