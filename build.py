from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re,base64
def source(names):
 return ''.join((Path('src')/f).read_text() for f in names.split())
import hashlib
script='\n'+source('engine.js data.js import.js review.js app.js vault.js')
digest=base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
app=source('ui').rstrip().replace('VAULTCSS',source('vault.css')).replace('VAULT',source('vault.html')).replace('SCRIPT_HASH',digest)+script+'</script></html>'
for f in ['index.html','Satr.html']: (Path('public')/f).write_text(app)
Path('verify.js').write_text(source('engine.js data.js checks.js'))
# Each page pins its own script. The server also limits every page to known scripts.
import json
hashes=[digest]
for name in ['pitch','download']:
 if name=='download':
  with ZipFile('public/Satr-C4.zip','w',ZIP_DEFLATED) as z:
   for f in ['public/Satr.html','public/pitch.html','public/Satr-Pitch.pdf','public/sample.docx','README.md','HANDOFF.md','docs/workspace.png','verify.js','fixtures.json']:z.write(f,f if f.startswith('docs/') else Path(f).name)
  p=Path('public/download.html')
  p.write_text(re.sub(r'atob\("[^"]+"\)','atob("'+base64.b64encode(Path('public/Satr-C4.zip').read_bytes()).decode()+'")',p.read_text()))
 p=Path('public/'+name+'.html')
 html=p.read_text()
 js=html.split('<script>')[1].split('</script>')[0]
 h=base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
 hashes.append(h)
 if name=='pitch':p.write_text(re.sub(r"script-src 'sha256-[^']+'","script-src 'sha256-"+h+"'",html))
path=Path('vercel.json')
conf=json.loads(path.read_text())
for h in conf['headers'][0]['headers']:
 if h['key']=='Content-Security-Policy':
  h['value']="default-src 'none'; script-src "+' '.join("'sha256-"+v+"'" for v in hashes)+"; style-src 'unsafe-inline'; img-src data:; media-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'"
path.write_text(json.dumps(conf,indent=2)+'\n')
