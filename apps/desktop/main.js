import { app, BrowserWindow, shell } from 'electron';
import { join } from 'node:path';
const dev=process.env.NODE_ENV !== 'production' && !app.isPackaged;
function createWindow(){
 const win=new BrowserWindow({width:1450,height:930,minWidth:900,minHeight:650,backgroundColor:'#10141e',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://')) shell.openExternal(url);return {action:'deny'};});
 win.webContents.on('will-navigate',(event,url)=>{const allowed=dev?url.startsWith('http://localhost:5173/'):url.startsWith('file://');if(!allowed)event.preventDefault();});
 if(dev)win.loadURL('http://localhost:5173');else win.loadFile(join(import.meta.dirname,'../web/dist/index.html'));
}
app.whenReady().then(()=>{createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
