const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('mailhubDesktop',{accounts:()=>ipcRenderer.invoke('gmail:accounts'),inbox:(emails,notify)=>ipcRenderer.invoke('gmail:inbox',emails,notify),read:(email,id)=>ipcRenderer.invoke('gmail:read',email,id),send:data=>ipcRenderer.invoke('gmail:send',data)});
