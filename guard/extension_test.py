from playwright.sync_api import sync_playwright
from pathlib import Path
from tempfile import TemporaryDirectory
import os
with sync_playwright() as p, TemporaryDirectory() as d:
 path=Path('guard/dist/extension').resolve()
 c=p.chromium.launch_persistent_context(d,executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-gpu',f'--disable-extensions-except={path}',f'--load-extension={path}'],permissions=['clipboard-read','clipboard-write'])
 c.route('**/*',lambda r:r.fulfill(content_type='text/html',body="""<textarea></textarea><input type=file><script>window.events=[];for(let e of ['paste','input','change'])document.addEventListener(e,x=>events.push(x.type+':'+(x.target.files?.[0]?.name||x.target.value)),true)</script>"""))
 t=c.new_page()
 t.set_default_timeout(3000)
 t.on('pageerror',lambda e: print(e))
 t.on('console',lambda m: print(m.text))
 t.goto('https://claude.ai/mock')
 def paste():
  t.locator('textarea').focus()
  t.evaluate("navigator.clipboard.writeText('test@example.test')")
  t.keyboard.press('Control+v')
  t.wait_for_timeout(250)
 paste()
 print(t.evaluate('[document.activeElement.tagName,events]'))
 assert t.input_value('textarea')=='' and t.evaluate('events.length')==0
 t.keyboard.press('Escape')
 paste()
 t.keyboard.press('Tab');t.keyboard.press('Enter')
 t.wait_for_timeout(200)
 print(t.evaluate('events'))
 assert t.input_value('textarea')=='[EMAIL_1]'
 t.evaluate('document.activeElement.blur();events=[]')
 t.set_input_files('input',dict(name='secret.txt',mimeType='text/plain',buffer=b'test@example.test'))
 print(t.evaluate('events'));assert t.evaluate('events.length')==0
 t.keyboard.press('Enter');t.wait_for_timeout(200)
 print(t.evaluate('events'));assert t.evaluate('events.length')==0
 t.keyboard.press('Tab');t.keyboard.press('Enter')
 print(t.evaluate('events'))
 assert t.evaluate("document.querySelector('input').files[0].text()")=='[EMAIL_1]'
 assert t.evaluate("events.every(x=>x.endsWith('satr-protected.txt'))")
 print('Extension OK')
 t.evaluate('events=[]')
 t.set_input_files('input','public/sample.docx')
 t.keyboard.press('Escape')
 assert t.evaluate('events.length===0 && !document.querySelector("input").files.length')
 t.set_input_files('input','public/sample.docx')
 t.keyboard.press('Enter');t.wait_for_timeout(400)
 assert t.evaluate('events.length===0')
 t.keyboard.press('Tab');t.keyboard.press('Enter')
 word=t.evaluate("document.querySelector('input').files[0].text()")
 assert '[EMAIL_1]' in word and 'sara@example.test' not in word
 t.evaluate('events=[]')
 t.set_input_files('input',dict(name='unsupported.pdf',mimeType='application/pdf',buffer=b'mock'))
 t.keyboard.press('Escape')
 assert t.evaluate('events.length===0 && !document.querySelector("input").files.length')
 print('DOCX, cancellation and unsupported file checks passed')
