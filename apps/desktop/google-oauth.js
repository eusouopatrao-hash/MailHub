import {responseJson} from './gmail-json.js';
import { shell, safeStorage, app } from 'electron';
import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, rename, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
let pending=false;
const disconnecting=new Set();
export async function connectGoogle(){
 if(disconnecting.size)throw Error('Desconexão em andamento.');
 if(pending)throw Error('Uma autorização já está em andamento.');
 pending=true;
 let server,timer;
 try{
  if(!safeStorage.isEncryptionAvailable())throw Error('Criptografia do sistema indisponível.');
  const root=join(process.env.LOCALAPPDATA||app.getPath('userData'),'MailHub');
  const {installed:c}=JSON.parse(await readFile(join(root,'credentials','google-desktop.json'),'utf8'));
  if(!c?.client_id||!c?.client_secret)throw Error('Credenciais Desktop inválidas.');
  const verifier=randomBytes(48).toString('base64url'),state=randomBytes(32).toString('base64url');
  let resolveCode,rejectCode;
  const codePromise=new Promise((resolve,reject)=>{resolveCode=resolve;rejectCode=reject;});
  codePromise.catch(()=>{});
  server=createServer((req,res)=>{
   const u=new URL(req.url,'http://127.0.0.1');
   if(req.method!=='GET'||u.pathname!=='/oauth/callback'||u.searchParams.get('state')!==state){res.writeHead(400);res.end('Invalid request');return;}
   const code=u.searchParams.get('code');
   res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
   res.end(code?'Autorização recebida. Volte ao MailHub.':'Autorização cancelada.');
   if(code)resolveCode(code);else rejectCode(Error('Autorização recusada.'));
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const redirect='http://127.0.0.1:'+server.address().port+'/oauth/callback';
  const params=new URLSearchParams({client_id:c.client_id,redirect_uri:redirect,response_type:'code',scope:'openid email https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.send',access_type:'offline',prompt:'consent select_account',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
  timer=setTimeout(()=>rejectCode(Error('Tempo de autorização esgotado.')),180000);
  await shell.openExternal('https://accounts.google.com/o/oauth2/v2/auth?'+params);
  const code=await codePromise;
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({code,client_id:c.client_id,client_secret:c.client_secret,redirect_uri:redirect,code_verifier:verifier,grant_type:'authorization_code'}),signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Google recusou a troca de autorização: HTTP '+response.status);
  const tokens=await responseJson(response,'Google troca OAuth');
  if(!tokens.access_token||!tokens.refresh_token)throw Error('Google não forneceu autorização renovável.');
  const profile=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile',{headers:{Authorization:'Bearer '+tokens.access_token},signal:AbortSignal.timeout(30000)});
  if(!profile.ok)throw Error('Não foi possível identificar a caixa Gmail.');
  const {emailAddress}=await responseJson(profile,'Google perfil Gmail');
  if(typeof emailAddress!=='string'||!emailAddress.includes('@'))throw Error('Conta inválida.');
  const dir=join(root,'oauth');await mkdir(dir,{recursive:true});
  const file=join(dir,createHash('sha256').update(emailAddress.toLowerCase()).digest('hex')+'.bin');
  await writeFile(file+'.tmp',safeStorage.encryptString(JSON.stringify({email:emailAddress,tokens,expiresAt:Date.now()+Number(tokens.expires_in||3600)*1000})));
  await rename(file+'.tmp',file);
  return emailAddress;
 }finally{clearTimeout(timer);server?.close();pending=false;}
}

const refreshing=new Map();
function vaultRoot(){return join(process.env.LOCALAPPDATA||app.getPath('userData'),'MailHub');}
async function readAccount(file){
 if(!safeStorage.isEncryptionAvailable())throw Error('Cofre indisponível.');
 const record=JSON.parse(safeStorage.decryptString(await readFile(join(vaultRoot(),'oauth',file))));
 if(typeof record.email!=='string'||!record.tokens?.refresh_token)throw Error('Registro inválido.');
 return record;
}
export async function listGoogleAccounts(){
 let files;
 try{files=await readdir(join(vaultRoot(),'oauth'));}catch(e){if(e.code==='ENOENT')return [];throw e;}
 const result=[];
 for(const file of files.filter(f=>/^[a-f0-9]{64}\.bin$/.test(f))){
  try{const record=await readAccount(file);result.push({email:record.email});}catch{result.push({email:null,error:'Registro inacessível'});}
 }
 return result;
}
export async function googleAccessToken(email){
 const file=createHash('sha256').update(email.toLowerCase()).digest('hex')+'.bin';
 if(disconnecting.has(file))throw Error('Conta em desconexão.');
 if(refreshing.has(file))return refreshing.get(file);
 const task=(async()=>{
  const record=await readAccount(file);
  if(record.email.toLowerCase()!==email.toLowerCase())throw Error('Conta inválida.');
  if(record.tokens.access_token&&Date.now()<record.expiresAt-60000)return record.tokens.access_token;
  let c;try{({installed:c}=JSON.parse(await readFile(join(vaultRoot(),'credentials','google-desktop.json'),'utf8')));}catch{throw Error('Arquivo local de credenciais Google ausente ou JSON inválido.');}if(!c?.client_id||!c?.client_secret)throw Error('Credenciais Desktop inválidas.');
  const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:c.client_id,client_secret:c.client_secret,refresh_token:record.tokens.refresh_token,grant_type:'refresh_token'}),signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('Não foi possível renovar a autorização Google (HTTP '+res.status+').');
  const next=await responseJson(res,'Google renovação OAuth');
  if(!next.access_token)throw Error('Resposta de renovação inválida.');
  record.tokens={...record.tokens,...next,refresh_token:next.refresh_token||record.tokens.refresh_token};
  record.expiresAt=Date.now()+Number(next.expires_in||3600)*1000;
  const path=join(vaultRoot(),'oauth',file);
  await writeFile(path+'.refresh',safeStorage.encryptString(JSON.stringify(record)));
  await rename(path+'.refresh',path);
  return next.access_token;
 })();
 refreshing.set(file,task);
 try{return await task;}finally{refreshing.delete(file);}
}

export async function disconnectGoogle(email){
 const file=createHash('sha256').update(email.toLowerCase()).digest('hex')+'.bin';
 if(pending||disconnecting.has(file))throw Error('Outra operação de autorização está em andamento.');
 disconnecting.add(file);
 try{
 await refreshing.get(file)?.catch(()=>{});
 const record=await readAccount(file);
 if(record.email.toLowerCase()!==email.toLowerCase())throw Error('Conta inválida.');
 let revoked=false;
 try{const r=await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:record.tokens.refresh_token}),signal:AbortSignal.timeout(15000)});revoked=r.ok;}catch{}
 const path=join(vaultRoot(),'oauth',file);
 await rm(path+'.refresh',{force:true});await rm(path+'.tmp',{force:true});await rm(path,{force:true});
 return {revoked};
 }finally{disconnecting.delete(file);}
}

export async function googleCapabilities(email){const file=createHash('sha256').update(email.toLowerCase()).digest('hex')+'.bin';const record=await readAccount(file);const scope=record.tokens.scope;return {modify:typeof scope==='string'?scope.split(/\s+/).includes('https://www.googleapis.com/auth/gmail.modify'):null};}
