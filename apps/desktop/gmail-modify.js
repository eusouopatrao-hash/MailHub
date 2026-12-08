import {googleAccessToken} from './google-oauth.js';
import {clearAccountCache} from './gmail-cache.js';
export async function modifyMessage(email,id,action){
 const changes={read:{removeLabelIds:['UNREAD']},unread:{addLabelIds:['UNREAD']},star:{addLabelIds:['STARRED']},unstar:{removeLabelIds:['STARRED']}};
 if(typeof email!=='string'||email.length>254||typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id)||!Object.hasOwn(changes,action))throw Error('Operação inválida.');
 const token=await googleAccessToken(email);
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/'+encodeURIComponent(id)+'/modify',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(changes[action]),signal:AbortSignal.timeout(30000)});
 if(r.status===403)return {ok:false,error:'Permissão insuficiente. Reconecte a conta Google para autorizar alterações.'};
 if(!r.ok)return {ok:false,error:'Alteração não confirmada (HTTP '+r.status+'). Atualize a pasta.'};
 const m=await r.json();await clearAccountCache(email).catch(()=>{});
 return {ok:true,unread:m.labelIds?.includes('UNREAD')||false,starred:m.labelIds?.includes('STARRED')||false};
}
