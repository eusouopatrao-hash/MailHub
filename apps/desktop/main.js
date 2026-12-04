import { app, BrowserWindow, Menu } from 'electron';
import { join } from 'node:path';
const dev=process.env.MAILHUB_DEV==='1';
function createWindow(){
 const win=new BrowserWindow({width:1450,height:930,minWidth:900,minHeight:650,backgroundColor:'#10141e',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',event=>event.preventDefault());
 win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Arquivo',submenu:[{label:'Sair',role:'quit'}]},{label:'Editar',submenu:[{label:'Copiar',role:'copy'},{label:'Colar',role:'paste'},{label:'Selecionar tudo',role:'selectAll'}]},{label:'Exibir',submenu:[{label:'Recarregar',role:'reload'},{label:'Tela cheia',role:'togglefullscreen'}]}]));
 if(dev)win.loadURL('http://localhost:5173');else win.loadFile(join(import.meta.dirname,'../web/dist/index.html'));
}
app.whenReady().then(()=>{createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
