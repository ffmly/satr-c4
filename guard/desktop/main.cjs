const {app,BrowserWindow,clipboard,ipcMain,session}=require('electron')
const {join}=require('node:path')
const {createHash}=require('node:crypto')
const {guardScan,summary}=require('./local.cjs')
const fingerprint=s=>createHash('sha256').update(s).digest('hex')
let win,last='',pending=0,sequence=0,interval
function broadcast(data){
 if(win&&!win.isDestroyed())win.webContents.send('alert',data)
}
async function poll(){
 const text=await clipboard.readText(),hash=fingerprint(text)
 if(hash===last||!win||win.isDestroyed())return
 last=hash;pending=0;broadcast(null)
 if(!text.trim())return
 let valid=true,message
 try{
  const r=guardScan(text)
  if(!r.hits.length&&r.out===text)return
  message=summary(r)
 }catch(e){valid=false;message='Text exceeds supported limits. Review it manually.'}
 pending=++sequence
 broadcast({id:pending,valid,message})
 if(win.isMinimized())win.restore()
 win.showInactive();win.flashFrame(true)
}
function own(e){return win&&!win.isDestroyed()&&e.senderFrame===win.webContents.mainFrame}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',()=>win?.show())
 app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_,__,cb)=>cb(false))
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_,cb)=>cb({cancel:true}))
  win=new BrowserWindow({icon:join(__dirname,'icon.png'),width:600,height:790,minWidth:440,minHeight:570,autoHideMenuBar:true,webPreferences:{preload:join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:false,devTools:false}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.on('focus',()=>win.flashFrame(false))
  win.on('closed',()=>{clearInterval(interval);win=null;app.quit()})
  ipcMain.handle('review',async (e,id)=>{
   if(!own(e)||!id||pending!==id)return null
   const s=await clipboard.readText()
   if(fingerprint(s)!==last){poll();return null}
   try{return guardScan(s)}catch{return null}
  })
  ipcMain.on('dismiss',(e,id)=>{if(own(e)&&pending===id){pending=0;broadcast(null)}})
  ipcMain.handle('copy',async (e,s,id)=>{
   if(!own(e)||typeof s!=='string'||!s.trim()||s.length>150000)return false
   if(id&&(fingerprint(await clipboard.readText())!==last||id!==pending)){poll();return false}
   await clipboard.writeText(s);last=fingerprint(s);pending=0;broadcast(null);return true
  })
  win.webContents.once('did-finish-load',()=>{const tick=()=>poll().catch(()=>broadcast({id:-1,valid:false,message:'Clipboard unavailable. Retrying…'}));tick();interval=setInterval(tick,600)})
  win.loadFile(join(__dirname,'guard.html'))
 })
}
