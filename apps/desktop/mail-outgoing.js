import {randomBytes} from 'node:crypto';
export function attachmentMime(body,attachments=[]){
 const fold=s=>s.match(/.{1,76}/g)?.join('\r\n')||'';
 if(!Array.isArray(attachments)||attachments.length>10)throw Error('Máximo de 10 anexos.');
 let total=0;const parts=attachments.map(a=>{if(!a||typeof a.name!=='string'||!a.name.length||a.name.length>180||/[\x00-\x1f\x7f]/.test(a.name)||typeof a.data!=='string'||a.data.length>14000000||!/^[A-Za-z0-9+/]*={0,2}$/.test(a.data))throw Error('Anexo inválido.');const bytes=Buffer.from(a.data,'base64');total+=bytes.length;if(total>10000000)throw Error('Limite total de 10 MB.');return {name:encodeURIComponent(a.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)),data:fold(bytes.toString('base64'))};});
 const plain=['Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',fold(Buffer.from(body).toString('base64'))];
 if(!parts.length)return plain;
 const boundary='mailhub_'+randomBytes(18).toString('hex');
 return ['Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,...plain,...parts.flatMap(a=>['--'+boundary,'Content-Type: application/octet-stream',"Content-Disposition: attachment; filename*=UTF-8''"+a.name,'Content-Transfer-Encoding: base64','',a.data]),'--'+boundary+'--',''];
}
