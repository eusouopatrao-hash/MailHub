const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('mailhubDesktop',{inbox:()=>ipcRenderer.invoke('gmail:inbox'),read:(email,id)=>ipcRenderer.invoke('gmail:read',email,id)});
