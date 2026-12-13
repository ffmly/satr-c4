from pathlib import Path
import shutil,zipfile
root=Path(__file__).resolve().parents[1]
g=root/'guard'
for target in ['extension','desktop']:
 out=g/'dist'/target
 out.mkdir(exist_ok=True,parents=True)
 for p in [*(g/target).glob('*'),*(g/'shared').glob('*')]:
  if p.is_file():shutil.copy(p,out/p.name)
 engine=(root/'src/engine.js').read_text()
 (out/'engine.js').write_text(engine)
 (out/'word.js').write_text((root/'src/import.js').read_text().split('let importId=')[0])
 if target=='desktop':
  (out/'local.cjs').write_text(engine+'\n'+(g/'shared/common.js').read_text()+'\nmodule.exports={guardScan,summary}\n')
 else:
  with zipfile.ZipFile(root/'public/Satr-Guard-Extension.zip','w',zipfile.ZIP_DEFLATED) as z:
   for p in sorted(out.iterdir()):z.write(p,p.name)
