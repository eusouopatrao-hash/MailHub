import { googleAccessToken } from './google-oauth.js';
export async function sendGoogleMessage({account,to,subject,body}){
 const email=/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
 if(typeof account!=='string'||typeof to!=='string'||!email.test(account)||!email.test(to)||typeof subject!=='string'||/[\r\n]/.test(subject)||subject.length>200||typeof body!=='string'||body.length>100000)throw Error('Dados de envio inválidos.');
 const token=await googleAccessToken(account);
 const encoded='=?UTF-8?B?'+Buffer.from(subject).toString('base64')+'?=';
 const raw=Buffer.from(['From: '+account,'To: '+to,'Subject: '+encoded,'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',Buffer.from(body).toString('base64').match(/.{1,76}/g)?.join('\r\n')||''].join('\r\n')).toString('base64url');
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({raw}),signal:AbortSignal.timeout(30000)});
 if(!r.ok)return {sent:false,error:r.status>=500?'Envio não confirmado (HTTP '+r.status+'). Confira Enviados antes de repetir.':'Gmail recusou a solicitação (HTTP '+r.status+').'};
 return {sent:true};
}
