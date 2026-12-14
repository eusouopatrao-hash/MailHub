import {app,dialog,safeStorage} from 'electron';
import {createHash,randomBytes} from 'node:crypto';
import {dirname,join} from 'node:path';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {confirmOutgoing} from './mail-outgoing.js';
import {createStandardMail,publicStandardConfig,validateStandardConfig} from './standard-mail.js';

const provider=createStandardMail();
const pending=new Set();
function profileFile(id){
 if(typeof id!=='string'||!/^[-_a-zA-Z0-9]{1,128}$/.test(id))throw Error('Perfil inválido.');
 return join(app.getPath('userData'),'standard-mail',createHash('sha256').update(id).digest('hex')+'.bin');
}
function requireEncryption(){
 if(!safeStorage.isEncryptionAvailable()||safeStorage.getSelectedStorageBackend?.()==='basic_text')throw Error('Armazenamento seguro indisponível neste computador. A senha não foi salva.');
}
async function load(file){
 let raw;
 try{raw=await readFile(file);}catch(e){if(e.code==='ENOENT')return null;throw Error('Não foi possível consultar a configuração local.');}
 requireEncryption();
 try{return validateStandardConfig(JSON.parse(safeStorage.decryptString(raw)));}catch{throw Error('Não foi possível ler a configuração local. Remova e configure novamente a conta de teste.');}
}
async function save(file,config){
 requireEncryption();
 const tmp=file+'.'+randomBytes(6).toString('hex')+'.tmp';
 try{await mkdir(dirname(file),{recursive:true});await writeFile(tmp,safeStorage.encryptString(JSON.stringify(config)),{flag:'wx',mode:0o600});await rename(tmp,file);}
 catch{throw Error('Não foi possível salvar a configuração local.');}
 finally{await rm(tmp,{force:true}).catch(()=>{});}
}

export function registerStandardMail(ipcMain,trusted){
 ipcMain.handle('standard-mail:action',async(event,action,profile,data)=>{
  const win=trusted(event),file=profileFile(profile);
  if(pending.has(file))throw Error('Aguarde a operação atual.');
  pending.add(file);
  try{
   if(action==='remove'){
    const result=await dialog.showMessageBox(win,{type:'warning',buttons:['Cancelar','Remover'],defaultId:0,cancelId:0,message:'Remover a conta de teste deste perfil?',detail:'Nenhuma mensagem será apagada no provedor.'});
    if(result.response!==1)return {cancelled:true};
    await rm(file,{force:true});
    return {config:null};
   }
   if(action==='connect'){
    requireEncryption();
    const config=validateStandardConfig(data);
    const result=await dialog.showMessageBox(win,{type:'question',buttons:['Cancelar','Testar conexão'],defaultId:0,cancelId:0,message:'Testar esta conta de e-mail?',detail:config.address+'\nIMAP: '+config.imapHost+':993\nSMTP: '+config.smtpHost+':'+config.smtpPort+'\nNenhum e-mail será enviado durante o teste de conexão.'});
    if(result.response!==1)return {cancelled:true};
    await provider.verify(config);
    await save(file,config);
    return {config:publicStandardConfig(config)};
   }
   const c=await load(file);
   if(action==='status')return {config:c?publicStandardConfig(c):null};
   if(!c)throw Error('Conecte uma conta de teste primeiro.');
   if(action==='list')return {messages:await provider.inbox(c)};
   if(action==='read')return {message:await provider.read(c,data?.uid,data?.validity)};
   if(action==='send')return confirmOutgoing({account:c.address,to:data?.to,subject:data?.subject,body:data?.body},async({account,to,subject})=>{
    const r=await dialog.showMessageBox(win,{type:'question',buttons:['Cancelar','Enviar'],defaultId:0,cancelId:0,message:'Enviar este e-mail pelo SMTP?',detail:'De: '+account+'\nPara: '+to+'\nAssunto: '+subject});
    return r.response===1;
   },({raw})=>provider.send(c,data.to,raw));
   throw Error('Operação inválida.');
  }finally{pending.delete(file);}
 });
}
