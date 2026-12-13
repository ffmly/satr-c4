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
