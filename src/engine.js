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
