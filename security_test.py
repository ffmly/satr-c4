import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 t=b.new_page()
 t.set_default_timeout(9000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.route('https://satr.test/',lambda r:r.fulfill(content_type='text/html',body=Path('public/index.html').read_text()))
 t.goto('https://satr.test/')
 t.click('#security')
 t.click('#quality')
 t.get_by_text('6 / 6 passed').wait_for()
 pw='fictional demo testing only'
 for i in range(2):
  t.check('#reviewed')
  for k in ('#keyA','#keyB'):t.fill(k,pw)
  with t.expect_download() as d:t.click('#seal')
  file=d.value.path().read_bytes()
  assert b'In' not in file and b'PERSON' not in file
  assert t.locator('#blocks div').count()==i+1
 h=t.inner_text('#headHash')
 def check(data,key,hashval,ok):
  t.set_input_files('#packet',dict(name='demo.satr',mimeType='application/octet-stream',buffer=data))
  t.fill('#unlockKey',key)
  t.fill('#trusted',hashval)
  t.click('#verify')
  t.locator('#verifyStatus').filter(has_text='Trusted hash matched' if ok else 'Verification failed').wait_for()
  assert t.is_visible('#opened')==ok
  if ok:assert '[PERSON_1]' in t.inner_text('#opened')
 check(file,pw,h,True)
 check(file,pw+'x',h,False)
 check(file[:-1]+(b'0' if file[-1:]!=b'0' else b'1'),pw,h,False)
 check(file,pw,'f'*64,False)
 assert t.evaluate("""async()=>{let blocks=structuredClone(chain);blocks[0].commit='0'.repeat(64);try{await validate({text:result.out,blocks},'');return false}catch{return true}}""")
 t.evaluate('forget()')
 assert t.evaluate('!raw&&!chain.length&&!document.getElementById("opened").textContent')
 assert not errors, errors
 print('Security checks passed')
