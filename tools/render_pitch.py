from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-background-timer-throttling'])
 t=b.new_page(viewport={'width':1280,'height':720},reduced_motion='no-preference')
 t.set_content(Path('public/pitch.html').read_text())
 t.evaluate("""()=>{pause();document.querySelector('footer').style.display='none';document.querySelector('#elapsed').style.display='none';document.querySelector('#progress').style.bottom='0'}""")
 assert t.evaluate('slides.length===durations.length && slides.length===17')
 t.pdf(path='public/Satr-Pitch.pdf',print_background=True,prefer_css_page_size=True)
 f=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','20','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','public/Satr.mp4'],stdin=subprocess.PIPE)
 c=t.context.new_cdp_session(t)
 import base64
 for i,d in enumerate(t.evaluate('durations')):
  t.evaluate("""n=>{show(n);window.anim=document.querySelector('section.active').getAnimations({subtree:true});for(const a of anim)a.pause()}""",i)
  end=[6,4,3,5,4,4,5,4,4,4,3,5,10,4,4,4,3][i]
  for j in range(d*20):
   if j<=end*20:
    t.evaluate("""([j,i])=>{for(let a of anim)a.currentTime=j*50;if(i===11&&j%12===0)cipher()}""",[j,i])
    frame=base64.b64decode(c.send('Page.captureScreenshot',{'format':'jpeg','quality':91,'optimizeForSpeed':True})['data'])
   f.stdin.write(frame)
  print(i+1,flush=True)
 f.stdin.close();assert f.wait()==0
