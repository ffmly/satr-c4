const types={PERSON:'Name',PHONE:'Phone',EMAIL:'Email',RIB:'RIB / RIP',CARD:'Card',NIN:'National ID',NIF:'Tax ID',CCP:'CCP',DOB:'Birth date',ADDRESS:'Address',ACCOUNT:'Account',LONG:'Long number',MANUAL:'Manual',NUMBER:'Number'}
const digits=s=>s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)).replace(/\u00a0/g,' ')
const words=s=>[...s.matchAll(/[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*/gu)]
// Logistic regression over adjacent word pairs. Only synthetic training phrases.
const first='Amine Sara Yacine Inès Lila Riad Nadia Karim Samir Salim Malek Amina Imane Yasmine أمين سمير سارة ليلى مريم يوسف كريم نادية علي ياسين سلمى أمينة'.split(' ')
const last='Bensaid Meziane Belkacem Amrani Haddad Benali Saidi Mansouri حداد بنعلي مراد قادري منصوري بوسعيد'.split(' ')
const cues='Mme M Mr Monsieur Madame Client Cliente Titulaire Nom Bénéficiaire Demandeur السيد السيدة العميل الزبون المستفيد الاسم'.toLowerCase().split(' ')
const verbs='demande signale confirme souhaite conteste déclare réclame sollicite a reçoit يطلب يؤكد تطلب أبلغ قدم ترفض يشكو'.split(' ')
function features(w,i){
 const a=w[i][0],b=w[i+1][0],prev=w[i-1]?.[0].toLowerCase(),next=w[i+2]?.[0].toLowerCase()
 const cap=x=>/^\p{Lu}/u.test(x), ar=/\p{Script=Arabic}/u.test(a)
 return ['bias',cues.includes(prev)&&'cue',verbs.includes(next)&&'verb',cap(a)&&cap(b)&&'caps',ar&&'arabic',first.some(x=>x.toLowerCase()==a.toLowerCase())&&'first',last.some(x=>x.toLowerCase()==b.toLowerCase())&&'last',(!ar&&(!cap(a)||!cap(b)))&&'lower',/^(de|du|la|le|من|في|إلى|طلب|تحويل|حساب|العميل|السيد|السيدة|رقم|على|تم)$/i.test(b)&&'stop'].filter(Boolean)
}
const weights={}
function prob(f){return 1/(1+Math.exp(-f.reduce((n,k)=>n+(weights[k]||0),0)))}
const train=[]
function example(s,at=-1){let w=words(s);for(let i=0;i<w.length-1;i++)train.push([features(w,i),+(i===at)])}
for(let i=0;i<84;i++){
 let ar=i%2, a=i%3?'Sara':'Dounia',b=i%4?'Belkacem':'Ziani'
 if(ar){a=i%3?'سمير':'جمال';b=i%4?'حداد':'زاوي'}
 example((i%5?cues[i%cues.length]+' ':'')+a+' '+b+(i%4? ' '+verbs[i%verbs.length]:''),i%5?1:0)
 example(['Banque Centrale Agence Constantine','Service Client demande de crédit','طلب تحويل مبلغ إلى حساب','العميل يطلب تحويل مبلغ','Dossier Client en attente','Carte Gold expire demain','Le client conteste le débit'][i%7])
}
for(let epoch=0;epoch<32;epoch++)for(let [f,y] of train){let d=.09*(y-prob(f));for(let k of f)weights[k]=(weights[k]||0)*.99995+d}
function luhn(s){return [...s].reverse().reduce((v,c,i)=>v+(i%2?+c*2-(c>4?9:0):+c),0)%10===0}
function scan(raw,mode='balanced',manual=[],kept=new Set()){
 let s=digits(raw),hits=[],add=(a,b,t,why)=>{if(!hits.some(h=>a<h.b&&b>h.a))hits.push({a,b,t,why})}

 function rule(re,t,why='Pattern',group=0){for(let m of s.matchAll(re)){let v=m[group].trim(),a=m.index+m[0].lastIndexOf(v);add(a,a+v.length,t,why)}}
 rule(/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[a-z]{2,}/giu,'EMAIL')
 rule(/(?:adresse|domicilié[e]? à|العنوان|عنوان)\s*[:：-]?[ \t]*([^\n;؛!؟.]{4,100})/giu,'ADDRESS','Address label',1)
 rule(/(?:né[e]?(?: le)?|naissance|dob|تاريخ الميلاد|مواليد)\s*[:：-]?\s*(\d{1,4}[/.-]\d\d?[/.-]\d{2,4})/giu,'DOB','Birth label',1)
 for(let [t,label] of Object.entries({RIB:'RIB|RIP',NIF:'NIF|الرقم الجبائي',NIN:'NIN|رقم التعريف الوطني',CCP:'CCP|الحساب البريدي',ACCOUNT:'compte|account|رقم الحساب'}))
 rule(new RegExp('(?:'+label+')(?:[ \\t]*(?:n°|numéro))?[ \\t]*[:#-]?[ \\t]*(\\d(?:[ .\\t/-]?\\d){4,23})(?!\\d)','giu'),t,'Identifier label',1)
 rule(/(?<!\d)(?:(?:\+|00)?213[ .-]?(?:\(0\)[ .-]?)?|0)[567](?:[ .-]?\d){8}(?!\d)/g,'PHONE','DZ mobile')
 for(let m of s.matchAll(/(?<!\d)\d(?:[ .-]?\d){11,}(?!\d)/g)){
 let n=m[0].replace(/\D/g,''),card=n.length<=19&&luhn(n)
 add(m.index,m.index+m[0].length,n.length==20?'RIB':card?'CARD':n.length==18?'NIN':n.length==15?'NIF':n.length==16?'CARD':'LONG',card&&n.length<=19?'Luhn pass':'Length heuristic')
 }
 if(mode!=='rules'){
 let w=words(s),pairs=[]
 for(let i=0;i<w.length-1;i++){
 let a=w[i].index,b=w[i+1].index+w[i+1][0].length
 if(!/^[ \t]+$/.test(s.slice(a+w[i][0].length,w[i+1].index)))continue
 let p=prob(features(w,i));if(p>.49)pairs.push({a,b,p})
 }
 for(let {a,b} of pairs.sort((x,y)=>y.p-x.p))add(a,b,'PERSON','Local name model')
 let seenNames=new Set();for(let h of [...hits].filter(h=>h.t==="PERSON")){if(seenNames.has(s.slice(h.a,h.b)))continue;seenNames.add(s.slice(h.a,h.b))
 let v=s.slice(h.a,h.b)
 rule(new RegExp('(?<![\\p{L}])'+v.replace(/\s+/g,'[ \\t]+')+'(?![\\p{L}])','giu'),'PERSON','Repeated name')
 }
 }
 if(mode==='strict')rule(/\d+(?:[., /-]\d+)*/g,'NUMBER','All numbers')
 hits=hits.filter(h=>!kept.has(h.a+':'+h.b))
 for(let h of manual){
  let a=h.a,b=h.b
  hits=hits.filter(x=>{
   if(a>=x.b||b<=x.a)return true
   a=Math.min(a,x.a);b=Math.max(b,x.b);return false
  })
  add(a,b,'MANUAL','Selected by reviewer')
 }
 let ids=new Map(),counts={},out='',pos=0
 for(let h of hits.sort((a,b)=>a.a-b.a)){
 let v=s.slice(h.a,h.b).toLowerCase().replace(/\s+/g,' ')
 if(!['PERSON','ADDRESS','EMAIL','MANUAL'].includes(h.t))v=v.replace(/\D/g,'')
 if(h.t==='PHONE')v=v.replace(/^(?:00)?2130?/,'0')
 let k=h.t+':'+v
 if(!ids.has(k)){let token;do{counts[h.t]=(counts[h.t]||0)+1;token='['+h.t+'_'+counts[h.t]+']'}while(raw.includes(token));ids.set(k,token)}
 h.token=ids.get(k);out+=raw.slice(pos,h.a)+h.token;pos=h.b
 }
 return {hits,out:out+raw.slice(pos),unique:ids.size}
}
const samples=[
['Transfer dispute · FR',`Objet : Virement en attente

Mme {PERSON:Inès Mansouri} signale un virement de 48 500 DZD effectué le 12/12/2026 vers le compte suivant :

RIB : {RIB:007 00123 4567890123 45}
Téléphone : {PHONE:0550 12 34 56}
E-mail : {EMAIL:ines.m@example.test}

{PERSON:Inès Mansouri} souhaite une confirmation sous 48 heures.`],
['Card dispute · AR',`الموضوع : اعتراض على عملية سحب

السيد {PERSON:يوسف حداد} يطلب مراجعة عملية سحب بقيمة ١٢٥٠٠ دج يوم ١١/١٢/٢٠٢٦.

رقم البطاقة : {CARD:4111-1111-1111-1111}
الهاتف : {PHONE:٠٦٦١ ٢٢ ٣٣ ٤٤}
رقم التعريف الوطني : {NIN:١٢٣٤٥٦٧٨٩٠١٢٣٤٥٦٧٨}

يرجى الاتصال بالسيد {PERSON:يوسف حداد} خلال ٢٤ ساعة.`],
['Postal account · FR + AR',`Client : {PERSON:Karim Haddad}
CCP : {CCP:12345678-90}
NIF : {NIF:123 456 789 012 345}
Adresse : {ADDRESS:12 rue fictive, Constantine}
Né le {DOB:01/02/1990}

طلب تحويل 3500 دج
Contact : {PHONE:+213 555 01 02 03} ou {PHONE:0555.01.02.03}.`],
['Business memo · FR',`Service Client
Virement de 25000 DZD à valider avant le 15/12/2026. Frais : 120 DZD. Réponse sous 72 heures.`]]
const test=[
['Virement de 2800 DZD pour Mme {PERSON:Lila Benali}. {PERSON:Lila Benali} confirme.', 'transfer','2800'],
['السيدة {PERSON:مريم مراد} تطلب سحب ٥٠٠ دج. الهاتف {PHONE:٠٥٥٠١٢٣٤٥٦}.','withdrawal','500'],
['RIP {RIB:123-22222-0000000000-01}. Dépôt de 7500 DZD. CCP {CCP:3456789/12}.','deposit','7500'],
['Retrait de 1 200 DA. Carte {CARD:5555 5555 5555 4444}. Contact {EMAIL:a+b@example.test}.','withdrawal','1200'],
['تحويل 4000 دج. رقم التعريف الوطني: {NIN:111111111111111111}، رقم الحساب: {ACCOUNT:123456789}.','transfer','4000'],
['NIF : {NIF:123.456.789.123.456}. Virement de 30 000 DZD. NIN {NIN:012345678912345678}.','transfer','30000'],
['Dépôt de 300 DA. Adresse : {ADDRESS:4 rue des Tests, Oran}. Date de naissance : {DOB:1998-07-12}.','deposit','300'],
['إيداع ٢٣٠٠ دج. العنوان: {ADDRESS:حي المثال، عنابة}؛ تاريخ الميلاد: {DOB:١٢/١٠/١٩٩٥}.','deposit','2300'],
['Retrait 900 DZD. Appeler {PHONE:+213-661-23-45-67} ou {PHONE:0661 23 45 67}.','withdrawal','900'],
['Carte Gold : retrait de 60 DA le 21/06/2025. Agence 123.','withdrawal','60'],
['طلب تحويل 200 دج خلال 24 ساعة.','transfer','200'],
['Dépôt 650 DA par {PERSON:Nora Touati}. Courriel {EMAIL:nora@example.test}.','deposit','650'],
['Compte n° {ACCOUNT:9876 5432 10}. CCP: {CCP:00123456 78}. Retrait 3300 DZD.','withdrawal','3300'],
['RIB {RIB:22200123456789012345}. Virement de 42 DZD. Carte {CARD:4111111111111112}.','transfer','42'],
['إيداع 900 دج. المستفيد {PERSON:علي قادري}. الرقم الجبائي {NIF:123456789123456}.','deposit','900'],
['Référence interne 123456789012. Virement 600 DZD sous 24 h.','transfer','600'],
['سحب ٧٥٠ دج. اتصل بـ {PERSON:فريد زروال} على {PHONE:٠٧٧٠-١٢-٣٤-٥٦}.','withdrawal','750'],
['Mme {PERSON:Amel Kaci} demande un dépôt de 720 DA. Née le {DOB:03.06.1988}.','deposit','720']]
function parse(s){
 let raw='',gold=[],pos=0
 for(let m of s.matchAll(/\{(\w+):([^}]+)\}/g)){raw+=s.slice(pos,m.index);gold.push({a:raw.length,b:raw.length+m[2].length,t:m[1]});raw+=m[2];pos=m.index+m[0].length}
 return {raw:raw+s.slice(pos),gold}
}
function task(s,intent,amount){
 s=digits(s)
 let kind=/virement|تحويل/i.test(s)?'transfer':/retrait|سحب/i.test(s)?'withdrawal':/dépôt|إيداع/i.test(s)?'deposit':''
 let value=s.match(/(\d[\d ]*)\s*(?:DA|DZD|دج)/i)?.[1].replace(/ /g,'')
 return +(intent===kind)+ +(value===amount)
}
function bench(mode){
 let rows={},before=0,after=0,errors=[]
 for(let [s,i,v] of test){
 let {raw,gold}=parse(s),{hits,out}=scan(raw,mode)
 before+=task(raw,i,v);after+=task(out,i,v)
 let same=(h,g)=>h.a===g.a&&h.b===g.b&&h.t===g.t
 for(let h of [...gold,...hits]){
 let row=rows[h.t]??=[0,0,0]
 if(gold.includes(h)){if(hits.some(g=>same(h,g)))row[0]++;else{row[2]++;errors.push(['Missed '+h.t,raw])}}
 else if(!gold.some(g=>same(h,g))){row[1]++;errors.push(['Extra '+h.t,raw])}
 }
 }
 let total=[0,1,2].map(j=>Object.values(rows).reduce((a,r)=>a+r[j],0))
 return {rows,total,before,after,errors}
}
const assert=require('node:assert/strict')
for(let mode of ['rules','balanced','strict']){
 const r=bench(mode)
 console.log(mode,r.total,r.before,r.after)
 console.table(r.rows)
}
assert.deepEqual(bench('balanced').total,[28,1,2])
assert.equal(bench('balanced').after,36)
assert.equal(bench('strict').after,18)
for(let [,s] of samples){
 const {raw,gold}=parse(s),{hits,out}=scan(raw)
 assert.deepEqual(hits.map(({a,b,t})=>({a,b,t})),gold)
 for(let {a,b} of gold)assert(!out.includes(raw.slice(a,b)))
}
assert.equal(scan('0550123456 +213 550 12 34 56').unique,1)
assert.equal(scan('[PHONE_1] 0550123456').out,'[PHONE_1] [PHONE_2]')
if(process.argv.includes('--fixtures'))require('node:fs').writeFileSync('fixtures.json',JSON.stringify(test.map(([s,intent,amount])=>({...parse(s),intent,amount})),null,2))
const exampleText='Contact test@example.test'
assert.equal(scan(exampleText,'balanced',[],new Set(['8:25'])).out,exampleText)
assert.equal(scan(exampleText).out,'Contact [EMAIL_1]')
assert.equal(scan('Example','balanced',[{a:0,b:7}]).out,'[MANUAL_1]')
