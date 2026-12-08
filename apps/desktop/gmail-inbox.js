import {responseJson} from './gmail-json.js';
import { readCache, writeCache } from './gmail-cache.js';
import { listGoogleAccounts, googleAccessToken } from './google-oauth.js';
import { folderQuery, folderCacheKey } from './gmail-folders.js';
export function inboxPreview(allowed){return folderPreview(allowed,'inbox');}
export async function folderPreview(allowed,folder,cursors){
 const query=folderQuery(folder);
 const accounts=(await listGoogleAccounts()).filter(a=>a.email&&(!allowed||allowed.includes(a.email.toLowerCase()))&&(!cursors||Object.hasOwn(cursors,a.email.toLowerCase())));
 const results=await Promise.all(accounts.map(async ({email})=>{
  try{
   const key=folderCacheKey(email,folder);
   const fresh=cursors||folder.startsWith('label:')?null:await readCache(key,60000);if(fresh&&!Array.isArray(fresh))return {...fresh,status:{email,state:'cached'}};
   const token=await googleAccessToken(email);
   async function get(path){
    const request=()=>fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});
    return responseJson(await request(),path.startsWith('messages?')?'Gmail listagem '+folder:'Gmail metadados',{retry:request,...(path.startsWith('messages?')?{empty204:{messages:[]}}:{})});
   }
   const page=await get(query+(cursors?'&pageToken='+encodeURIComponent(cursors[email.toLowerCase()]):''));
   const messages=[], failures=[];
   const items=page.messages||[];
   for(let i=0;i<items.length;i+=3){await Promise.all(items.slice(i,i+3).map(async item=>{
    try{const m=await get('messages/'+encodeURIComponent(item.id)+'?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&fields=id,internalDate,labelIds,payload(headers)');
    const header=name=>m.payload?.headers?.find(h=>h.name.toLowerCase()===name.toLowerCase())?.value||'';
    messages.push({id:m.id,account:email,sender:header('From'),to:header('To'),subject:header('Subject')||'(Sem assunto)',date:Number(m.internalDate)||0,unread:m.labelIds?.includes('UNREAD')||false,starred:m.labelIds?.includes('STARRED')||false});}catch(e){failures.push(e instanceof Error?e.message:'Falha');}
   }));}
   const nextPageToken=failures.length?(cursors?.[email.toLowerCase()]||null):(page.nextPageToken||null);
   if(!cursors&&!failures.length&&!folder.startsWith('label:'))await writeCache(key,{messages,nextPageToken}).catch(()=>{});
   return {messages,nextPageToken,status:{email,state:failures.length?'partial':'synced'},error:failures.length?email+': '+failures.length+' mensagens não consultadas ('+failures[0]+')':undefined};
  }catch(e){const cached=cursors||folder.startsWith('label:')?null:await readCache(folderCacheKey(email,folder),86400000);return {messages:Array.isArray(cached)?cached:cached?.messages||[],nextPageToken:cursors?.[email.toLowerCase()]||cached?.nextPageToken||null,status:{email,state:cached?'offline':/HTTP 401\b/.test(e instanceof Error?e.message:'')?'auth-error':'error'},error:email+': '+(cached?'Cache offline (até 24h). ':'')+(e instanceof Error?e.message:'Falha')};}
 }));
 return {messages:results.flatMap(r=>r.messages).sort((a,b)=>b.date-a.date),errors:results.flatMap(r=>r.error?[r.error]:[]),statuses:results.map(r=>r.status),cursors:Object.fromEntries(results.filter(r=>r.nextPageToken).map(r=>[r.status.email.toLowerCase(),r.nextPageToken]))};
}

export async function readGoogleMessage(email,id){
 if(typeof email!=='string'||typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw Error('Mensagem inválida.');
 const token=await googleAccessToken(email);
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/'+encodeURIComponent(id)+'?format=full',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('Gmail HTTP '+r.status);
 const m=await responseJson(r,'Gmail leitura'), plain=[],html=[],attachments=[];
 function walk(p){
  if(!p)return;
  if(p.filename||p.body?.attachmentId){attachments.push({name:p.filename||'Anexo',size:p.body?.size||0});return;}
  if(p.body?.data){const s=Buffer.from(p.body.data,'base64url').toString('utf8');if(p.mimeType==='text/plain')plain.push(s);else if(p.mimeType==='text/html')html.push(s);}
  for(const child of p.parts||[])walk(child);
 }
 walk(m.payload);
 const header=name=>m.payload?.headers?.find(h=>h.name.toLowerCase()===name.toLowerCase())?.value||'';
 return {body:plain.join('\n\n')||html.join('\n').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]*>/g,' ')||m.snippet||'(Sem conteúdo textual)',to:header('To'),attachments};
}

export async function listUserLabels(email){const token=await googleAccessToken(email);const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/labels?fields=labels(id,name,type)',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Gmail HTTP '+r.status);const data=await responseJson(r,'Gmail marcadores');return (data.labels||[]).filter(x=>x.type==='user'&&/^Label_[A-Za-z0-9_-]{1,100}$/.test(x.id)&&typeof x.name==='string').map(x=>({id:x.id,name:x.name}));}
