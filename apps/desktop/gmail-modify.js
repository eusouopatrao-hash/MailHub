import {responseJson} from './gmail-json.js';
import {googleAccessToken,googleCapabilities} from './google-oauth.js';
import {clearAccountCache} from './gmail-cache.js';
export async function modifyMessage(email,id,action){
 const changes={read:{removeLabelIds:['UNREAD']},unread:{addLabelIds:['UNREAD']},star:{addLabelIds:['STARRED']},unstar:{removeLabelIds:['STARRED']},archive:{removeLabelIds:['INBOX']},inbox:{addLabelIds:['INBOX'],removeLabelIds:['SPAM']},spam:{addLabelIds:['SPAM'],removeLabelIds:['INBOX']},trash:{},untrash:{}};
 if(typeof email!=='string'||email.length>254||typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id)||typeof action!=='string'||(!Object.hasOwn(changes,action)&&! /^(add|remove):Label_[A-Za-z0-9_-]{1,100}$/.test(action)))throw Error('Operação inválida.');
 const capability=await googleCapabilities(email);if(capability.modify===false)return {ok:false,error:'Conta ainda autorizada somente para leitura/envio. Reconecte pelo menu Arquivo e conceda gmail.modify.'};
 const token=await googleAccessToken(email);
 const endpoint=action==='trash'||action==='untrash'?action:'modify';
 const body=Object.hasOwn(changes,action)?changes[action]:{[action.startsWith('add:')?'addLabelIds':'removeLabelIds']:[action.split(':')[1]]};
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/'+encodeURIComponent(id)+'/'+endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:endpoint==='modify'?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
 if(r.status===403)return {ok:false,error:'Permissão insuficiente. Reconecte a conta Google para autorizar alterações.'};
 if(!r.ok)return {ok:false,error:'Alteração não confirmada (HTTP '+r.status+'). Atualize a pasta.'};
 await clearAccountCache(email).catch(()=>{});
 let m;try{m=await responseJson(r,'Gmail alteração '+action);}catch(e){return {ok:false,error:e.message+' Operação não confirmada; confira no Gmail antes de repetir.'};}if(!Array.isArray(m.labelIds))return {ok:false,error:'Gmail não retornou os marcadores atualizados. Confira no Gmail antes de repetir.'};
 return {ok:true,labels:m.labelIds||[],unread:m.labelIds?.includes('UNREAD')||false,starred:m.labelIds?.includes('STARRED')||false};
}
