import { shell, safeStorage, app } from 'electron';
import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
let pending=false;
export async function connectGoogle(){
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
  const params=new URLSearchParams({client_id:c.client_id,redirect_uri:redirect,response_type:'code',scope:'openid email https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send',access_type:'offline',prompt:'consent select_account',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
  timer=setTimeout(()=>rejectCode(Error('Tempo de autorização esgotado.')),180000);
  await shell.openExternal('https://accounts.google.com/o/oauth2/v2/auth?'+params);
  const code=await codePromise;
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({code,client_id:c.client_id,client_secret:c.client_secret,redirect_uri:redirect,code_verifier:verifier,grant_type:'authorization_code'}),signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Google recusou a troca de autorização: HTTP '+response.status);
  const tokens=await response.json();
  if(!tokens.access_token||!tokens.refresh_token)throw Error('Google não forneceu autorização renovável.');
  const profile=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile',{headers:{Authorization:'Bearer '+tokens.access_token},signal:AbortSignal.timeout(30000)});
  if(!profile.ok)throw Error('Não foi possível identificar a caixa Gmail.');
  const {emailAddress}=await profile.json();
  if(typeof emailAddress!=='string'||!emailAddress.includes('@'))throw Error('Conta inválida.');
  const dir=join(root,'oauth');await mkdir(dir,{recursive:true});
  const file=join(dir,createHash('sha256').update(emailAddress.toLowerCase()).digest('hex')+'.bin');
  await writeFile(file+'.tmp',safeStorage.encryptString(JSON.stringify({email:emailAddress,tokens,expiresAt:Date.now()+Number(tokens.expires_in||3600)*1000})));
  await rename(file+'.tmp',file);
  return emailAddress;
 }finally{clearTimeout(timer);server?.close();pending=false;}
}
