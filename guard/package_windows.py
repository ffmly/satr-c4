"""Build the portable unsigned Windows x64 archive from the pinned Electron ZIP."""
import hashlib,sys,zipfile
from pathlib import Path
from subprocess import run
base=Path(__file__).resolve().parent
run([sys.executable,str(base/'build.py')],check=True)
source=Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest()!='911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82':
 raise ValueError('Expected genuine Electron 45.7.0 win32-x64 release archive')
out=Path('Satr-Guard-Windows-x64.zip')
with zipfile.ZipFile(source) as runtime,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as package:
 for item in runtime.infolist():
  if item.is_dir() or item.filename=='resources/default_app.asar':continue
  name='Satr Guard.exe' if item.filename=='electron.exe' else item.filename
  package.writestr('Satr Guard/'+name,runtime.read(item))
 for f in (base/'dist/desktop').iterdir():
  if f.is_file():package.write(f,'Satr Guard/resources/app/'+f.name)
 package.write(base/'README.md','Satr Guard/README.md')
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None and 'Satr Guard/Satr Guard.exe' in z.namelist()
print(hashlib.sha256(out.read_bytes()).hexdigest(),out.name)
