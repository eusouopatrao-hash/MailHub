import {googleAccessToken} from './google-oauth.js';
import {responseJson} from './gmail-json.js';
import {clearAccountCache} from './gmail-cache.js';
const base='https://gmail.googleapis.com/gmail/v1/users/me/';
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
export function draftMime({account,to,subject,body}){
 const email=/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/;
 if(typeof account!=='string'||!email.test(account)||typeof to!=='string'||(to&&!email.test(to))||typeof subject!=='string'||/[\r\n]/.test(subject)||subject.length>200||typeof body!=='string'||body.length>100000)throw Error('Dados do rascunho inválidos. Use um destinatário simples.');
 return Buffer.from(['From: '+account,...(to?['To: '+to]:[]),'Subject: =?UTF-8?B?'+Buffer.from(subject).toString('base64')+'?=','MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',Buffer.from(body).toString('base64').match(/.{1,76}/g)?.join('\r\n')||''].join('\r\n')).toString('base64url');
}
export async function draftOperation(action,data){
 const {account,id}=data;
 if(typeof account!=='string'||account.length>254||!account.includes('@'))throw Error('Conta inválida.');
 const token=await googleAccessToken(account);
 async function req(path,method='GET',body){const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Gmail rascunhos — HTTP '+r.status);if(method==='DELETE')return {};return responseJson(r,'Gmail rascunhos',{...(method==='GET'&&path.startsWith('drafts?')?{empty204:{drafts:[]}}:{})});}
 if(action==='open'){
  if(!validId(id))throw Error('Mensagem inválida.');
  let pageToken;let found;
  do{const page=await req('drafts?maxResults=100'+(pageToken?'&pageToken='+encodeURIComponent(pageToken):''));found=(page.drafts||[]).find(d=>d.message?.id===id);pageToken=page.nextPageToken;}while(!found&&pageToken);
  if(!found||!validId(found.id))throw Error('Rascunho não localizado. Atualize a pasta.');
  const d=await req('drafts/'+found.id+'?format=full');const p=d.message?.payload;
  if(!p||p.mimeType!=='text/plain'||p.parts?.length||p.filename||p.body?.attachmentId)throw Error('Rascunho com HTML ou anexos: edite pelo Gmail para preservar o conteúdo.');
  const header=n=>p.headers?.find(h=>h.name.toLowerCase()===n)?.value||'';
  if(header('cc')||header('bcc')||header('reply-to')||header('in-reply-to')||header('references')||d.message?.threadId&&header('subject').startsWith('Re:'))throw Error('Rascunho com cabeçalhos adicionais: edite pelo Gmail.');
  return {id:found.id,to:header('to'),subject:header('subject'),body:Buffer.from(p.body?.data||'','base64url').toString('utf8')};
 }
 if(id&&!validId(id))throw Error('Rascunho inválido.');
 if(action==='save'){const d=await req(id?'drafts/'+id:'drafts',id?'PUT':'POST',{message:{raw:draftMime(data)}});if(!validId(d.id))throw Error('Salvamento não confirmado. Confira Rascunhos no Gmail.');await clearAccountCache(account).catch(()=>{});return {id:d.id};}
 if(action==='send'){if(!id)throw Error('Salve o rascunho antes de enviar.');const m=await req('drafts/send','POST',{id});if(!validId(m.id))throw Error('Envio não confirmado. Confira Enviados.');await clearAccountCache(account).catch(()=>{});return {sent:true};}
 if(action==='delete'){if(!id)throw Error('Rascunho inválido.');await req('drafts/'+id,'DELETE');await clearAccountCache(account).catch(()=>{});return {deleted:true};}
 throw Error('Operação inválida.');
}
