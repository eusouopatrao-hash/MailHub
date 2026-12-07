import { listGoogleAccounts, googleAccessToken } from './google-oauth.js';
export async function inboxPreview(){
 const accounts=(await listGoogleAccounts()).filter(a=>a.email);
 const results=await Promise.all(accounts.map(async ({email})=>{
  try{
   const token=await googleAccessToken(email);
   async function get(path){
    const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw Error('Gmail HTTP '+r.status);
    return r.json();
   }
   const page=await get('messages?labelIds=INBOX&maxResults=15');
   const messages=[];
   for(const item of page.messages||[]){
    const m=await get('messages/'+encodeURIComponent(item.id)+'?format=metadata&metadataHeaders=From&metadataHeaders=Subject');
    const header=name=>m.payload?.headers?.find(h=>h.name.toLowerCase()===name.toLowerCase())?.value||'';
    messages.push({id:m.id,account:email,sender:header('From'),subject:header('Subject')||'(Sem assunto)',date:Number(m.internalDate)||0,unread:m.labelIds?.includes('UNREAD')||false});
   }
   return {messages};
  }catch(e){return {messages:[],error:email+': '+(e instanceof Error?e.message:'Falha')};}
 }));
 return {messages:results.flatMap(r=>r.messages).sort((a,b)=>b.date-a.date),errors:results.flatMap(r=>r.error?[r.error]:[])};
}
