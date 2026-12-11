import {randomBytes} from 'node:crypto';
import {hasPdfHeader} from './attachment-preview.js';
export function validateAttachments(attachments){
 if(!Array.isArray(attachments)||attachments.length>10)throw Error('Máximo de 10 anexos.');
 let total=0;return attachments.map(a=>{if(!a||typeof a.name!=='string'||!a.name.length||a.name.length>180||/[\x00-\x1f\x7f\/\\\u202a-\u202e\u2066-\u2069]/.test(a.name)||!a.name.isWellFormed()||typeof a.data!=='string'||a.data.length>14000000||!/^[A-Za-z0-9+/]*={0,2}$/.test(a.data))throw Error('Anexo inválido.');const bytes=Buffer.from(a.data,'base64');if(bytes.toString('base64')!==a.data)throw Error('Anexo inválido.');total+=bytes.length;if(total>10000000)throw Error('Limite total de 10 MB.');return {name:a.name,bytes};});
}

export function attachmentMime(body,attachments=[]){
 const fold=s=>s.match(/.{1,76}/g)?.join('\r\n')||'';
 const parts=validateAttachments(attachments).map(({name,bytes})=>({name:encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)),mime:/\.pdf$/i.test(name)&&hasPdfHeader(bytes)?'application/pdf':'application/octet-stream',data:fold(bytes.toString('base64'))}));
 const plain=['Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',fold(Buffer.from(body).toString('base64'))];
 if(!parts.length)return plain;
 const boundary='mailhub_'+randomBytes(18).toString('hex');
 return ['Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,...plain,...parts.flatMap(a=>['--'+boundary,'Content-Type: '+a.mime,"Content-Disposition: attachment; filename*=UTF-8''"+a.name,'Content-Transfer-Encoding: base64','',a.data]),'--'+boundary+'--',''];
}

export async function confirmOutgoing(data, confirm, transmit) {
 if(!data||typeof data!=='object')return {sent:false,error:'Dados de envio inválidos.'};
 const {account,to,subject,body,attachments=[]}=data;
 let raw;
 try {
 const email=/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
 if(typeof account!=='string'||typeof to!=='string'||account.length>254||!email.test(account)||to.length>254||!email.test(to)||typeof subject!=='string'||/[\x00-\x1f\x7f]/.test(subject)||subject.length>200||typeof body!=='string'||body.length>100000)throw Error('Dados de envio inválidos.');
 const encoded='=?UTF-8?B?'+Buffer.from(subject).toString('base64')+'?=';
 raw=Buffer.from(['From: '+account,'To: '+to,'Subject: '+encoded,'MIME-Version: 1.0',...attachmentMime(body,attachments)].join('\r\n')).toString('base64url');
 } catch (error) {
  return {sent:false,error:error.message};
 }
 const names=attachments.map(a=>a.name);
 if(!await confirm({account,to,subject,body,names}))return {sent:false,cancelled:true};
 return transmit({account,raw});
}
