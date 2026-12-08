import { googleAccessToken } from './google-oauth.js';
export async function sendGoogleMessage({account,raw}){
 const token=await googleAccessToken(account);
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({raw}),signal:AbortSignal.timeout(30000)});
 if(!r.ok)return {sent:false,error:r.status>=500?'Envio não confirmado (HTTP '+r.status+'). Confira Enviados antes de repetir.':'Gmail recusou a solicitação (HTTP '+r.status+').'};
 return {sent:true};
}
