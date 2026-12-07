import { app, BrowserWindow, Menu, dialog } from 'electron';
import { join } from 'node:path';
import { inboxPreview } from './gmail-inbox.js';
import { connectGoogle, listGoogleAccounts } from './google-oauth.js';
const dev=process.env.MAILHUB_DEV==='1';
function createWindow(){
 const win=new BrowserWindow({width:1450,height:930,minWidth:900,minHeight:650,backgroundColor:'#10141e',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',event=>event.preventDefault());
 win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Arquivo',submenu:[{label:'Conectar conta Google',click:async()=>{try{const email=await connectGoogle();await dialog.showMessageBox(win,{type:'info',message:'Conta autorizada: '+email,detail:'Credenciais armazenadas localmente. Leitura de mensagens será habilitada na próxima etapa.'});}catch(e){await dialog.showMessageBox(win,{type:'error',message:'Não foi possível conectar a conta Google',detail:e instanceof Error?e.message:'Erro desconhecido'});}}},{label:'Contas Google conectadas',click:async()=>{try{const accounts=await listGoogleAccounts();await dialog.showMessageBox(win,{type:'info',message:'Contas Google conectadas',detail:accounts.length?accounts.map(a=>a.email||a.error).join('\n'):'Nenhuma conta autorizada.'});}catch(e){await dialog.showMessageBox(win,{type:'error',message:'Não foi possível consultar as contas',detail:e instanceof Error?e.message:'Erro desconhecido'});}}},{label:'Prévia da caixa de entrada Gmail',click:async()=>{try{const r=await inboxPreview();await dialog.showMessageBox(win,{type:'info',message:'Caixa de entrada Gmail — '+r.messages.length+' mensagens',detail:[...r.messages.map(m=>m.account+' | '+m.sender+' | '+m.subject),...r.errors].join('\n')||'Nenhuma mensagem encontrada.'});}catch(e){await dialog.showMessageBox(win,{type:'error',message:'Falha ao consultar Gmail',detail:e instanceof Error?e.message:'Erro desconhecido'});}}},{label:'Sair',role:'quit'}]},{label:'Editar',submenu:[{label:'Copiar',role:'copy'},{label:'Colar',role:'paste'},{label:'Selecionar tudo',role:'selectAll'}]},{label:'Exibir',submenu:[{label:'Recarregar',role:'reload'},{label:'Tela cheia',role:'togglefullscreen'}]}]));
 if(dev)win.loadURL('http://localhost:5173');else win.loadFile(join(import.meta.dirname,'../web/dist/index.html'));
}
app.whenReady().then(()=>{createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
