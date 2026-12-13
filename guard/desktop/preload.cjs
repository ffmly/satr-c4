const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('satrDesktop',{
 onAlert:fn=>ipcRenderer.on('alert',(_,data)=>fn(data)),
 review:id=>ipcRenderer.invoke('review',id),
 dismiss:id=>ipcRenderer.send('dismiss',id),
 copy:(s,id)=>ipcRenderer.invoke('copy',s,id)
})
