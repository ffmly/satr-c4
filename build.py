from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re,base64
def source(names):
 return ''.join((Path('src')/f).read_text() for f in names.split())
app=source('ui engine.js data.js import.js review.js app.js')
for f in ['index.html','Satr.html']: (Path('public')/f).write_text(app)
Path('verify.js').write_text(source('engine.js data.js checks.js'))
with ZipFile('public/Satr-C4.zip','w',ZIP_DEFLATED) as z:
 for f in ['public/Satr.html','public/sample.docx','README.md','verify.js','fixtures.json']:z.write(f,Path(f).name)
p=Path('public/download.html')
p.write_text(re.sub(r'atob\("[^"]+"\)','atob("'+base64.b64encode(Path('public/Satr-C4.zip').read_bytes()).decode()+'")',p.read_text()))
