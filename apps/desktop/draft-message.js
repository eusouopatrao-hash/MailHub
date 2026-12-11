import {attachmentMime, validateAttachments} from './mail-outgoing.js';

export const validDraftId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
const validEmail=s=>typeof s==='string'&&s.length<=254&&/^[^\s<>@,;\x00-\x1f\x7f]+@[^\s<>@,;\x00-\x1f\x7f]+\.[^\s<>@,;\x00-\x1f\x7f]+$/.test(s);
const unsupported=()=>Error('Rascunho em formato não suportado. Edite pelo Gmail para preservar o conteúdo.');
const readHeader=(part,key)=>part.headers?.find(h=>h.name.toLowerCase()===key)?.value||'';

export function draftMime({account,to,subject,body,attachments=[]}){
 if(!validEmail(account)||typeof to!=='string'||(to&&!validEmail(to))||typeof subject!=='string'||/[\x00-\x1f\x7f]/.test(subject)||subject.length>200||typeof body!=='string'||body.length>100000)throw Error('Dados do rascunho inválidos. Use um destinatário simples.');
 return Buffer.from(['From: '+account,...(to?['To: '+to]:[]),'Subject: =?UTF-8?B?'+Buffer.from(subject).toString('base64')+'?=','MIME-Version: 1.0',...attachmentMime(body,attachments)].join('\r\n')).toString('base64url');
}

function decoded(data,limit){
 if(typeof data!=='string'||data.length>Math.ceil(limit/3)*4||!/^[\w-]*={0,2}$/.test(data))throw Error('Conteúdo do rascunho inválido ou acima do limite.');
 const bytes=Buffer.from(data,'base64url');
 if(bytes.length>limit||bytes.toString('base64url')!==data.replace(/=+$/,''))throw Error('Conteúdo do rascunho inválido ou acima do limite.');
 return bytes;
}

export async function readDraftMessage(message,req,account){
 const p=message?.payload;
 if(!p)throw unsupported();
 const header=n=>readHeader(p,n);
 // Gmail may return the original encoded header rather than the decoded text.
 const encodedSubject=header('subject').match(/^=\?UTF-8\?B\?([A-Za-z0-9+/]*={0,2})\?=$/i);
 const subject=encodedSubject?new TextDecoder('utf-8',{fatal:true}).decode(Buffer.from(encodedSubject[1],'base64')):header('subject');
 if(['cc','bcc','reply-to','in-reply-to','references','sender','resent-from','resent-to'].some(header)||message.threadId&&/^Re:/i.test(subject))throw unsupported();
 const from=header('from');
 if(from&&(from.match(/<([^<>]+)>$/)?.[1]||from).toLowerCase()!==account.toLowerCase())throw unsupported();
 const rawTo=header('to');
 const to=rawTo.trim(); // Do not reduce multiple recipients to one.
 if(to&&!validEmail(to))throw unsupported();
 const parts=p.mimeType==='multipart/mixed'?p.parts:[p];
 if(!Array.isArray(parts)||!parts.length||parts.length>11)throw unsupported();
 const [text,...files]=parts;
 if(text?.mimeType!=='text/plain'||text.parts?.length||text.filename||text.body?.attachmentId||readHeader(text,'content-disposition')||readHeader(text,'content-id'))throw unsupported();
 const charset=readHeader(text,'content-type').match(/charset\s*=\s*"?([^";\s]+)/i)?.[1];
 if(charset&&!/^(utf-8|us-ascii)$/i.test(charset))throw unsupported();
 const body=new TextDecoder('utf-8',{fatal:true}).decode(decoded(text.body?.data??'',400000));
 if(body.length>100000)throw unsupported();

 // Validate the full structure and size before fetching any external part.
 let remaining=10000000;
 for(const file of files){
  const b=file?.body;
  if(typeof file?.filename!=='string'||!file.filename||file.parts?.length||!file.mimeType||/^(multipart|message)\//i.test(file.mimeType)||readHeader(file,'content-id')||!/^attachment(?:\s*;|\s*$)/i.test(readHeader(file,'content-disposition'))||!Number.isSafeInteger(b?.size)||b.size<0||b.size>remaining)throw unsupported();
  remaining-=b.size;
 }
 const attachments=[];
 for(const file of files){
  const {size,attachmentId,data}=file.body;
  if(attachmentId&&(!validDraftId(message.id)||typeof attachmentId!=='string'||!/^[A-Za-z0-9_-]{1,4096}$/.test(attachmentId)))throw unsupported();
  const found=attachmentId?await req('messages/'+message.id+'/attachments/'+attachmentId):{data:data??(size===0?'':undefined)};
  const bytes=decoded(found.data,size);
  if(bytes.length!==size)throw Error('O tamanho do anexo não confere. O rascunho foi preservado no Gmail.');
  attachments.push({name:file.filename,data:bytes.toString('base64')});
 }
 validateAttachments(attachments);
 return {to,subject,body,attachments};
}

export async function runDraftOperation(action,data,req){
 const {account,id}=data;
 if(!validEmail(account))throw Error('Conta inválida.');
 if(action==='open'||action==='resume'){
  if(!validDraftId(id))throw Error('Rascunho inválido.');
  let draftId=id;
  if(action==='open'){
   let pageToken;let found;
   do{const page=await req('drafts?maxResults=100'+(pageToken?'&pageToken='+encodeURIComponent(pageToken):''));found=(page.drafts||[]).find(d=>d.message?.id===id);pageToken=page.nextPageToken;}while(!found&&pageToken);
   if(!validDraftId(found?.id))throw Error('Rascunho não localizado. Atualize a pasta.');
   draftId=found.id;
  }
  const d=await req('drafts/'+draftId+'?format=full');
  return {id:draftId,...await readDraftMessage(d.message,req,account)};
 }
 if(id&&!validDraftId(id))throw Error('Rascunho inválido.');
 if(action==='save'){
  const d=await req(id?'drafts/'+id:'drafts',id?'PUT':'POST',{message:{raw:draftMime(data)}});
  if(!validDraftId(d.id))throw Error('Salvamento não confirmado. Confira Rascunhos no Gmail.');
  return {id:d.id};
 }
 if(action==='send'){
  if(!id)throw Error('Salve o rascunho antes de enviar.');
  const m=await req('drafts/send','POST',{id});
  if(!validDraftId(m.id))throw Error('Envio não confirmado. Confira Enviados.');
  return {sent:true};
 }
 if(action==='delete'){
  if(!id)throw Error('Rascunho inválido.');
  await req('drafts/'+id,'DELETE');
  return {deleted:true};
 }
 throw Error('Operação inválida.');
}
