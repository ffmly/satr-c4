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
