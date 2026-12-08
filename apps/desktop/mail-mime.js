// Normalized MIME tree; provider adapters supply decoded part data.
export function parseMime(root){
 const plain=[],html=[],attachments=[];let count=0;
 function walk(p,depth=0){
  if(!p||depth>30||++count>1000)return;
  const header=n=>(p.headers||[]).find(h=>String(h.name).toLowerCase()===n)?.value||'';
  const type=String(p.mimeType||'application/octet-stream').toLowerCase();
  const disposition=header('content-disposition');
  const cid=header('content-id').replace(/^<|>$/g,'');
  if(p.filename||p.body?.attachmentId||/^attachment\b/i.test(disposition)||cid){
   attachments.push({name:p.filename||'Anexo',size:Number(p.body?.size)||0,mimeType:type,partId:p.partId||'',attachmentId:p.body?.attachmentId||'',contentId:cid,data:cid?p.body?.data:undefined,inline:!!cid||/^inline\b/i.test(disposition)});return;
  }
  if(p.body?.data&&(type==='text/plain'||type==='text/html')){
   const raw=Buffer.from(p.body.data,'base64url');
   const charset=header('content-type').match(/charset\s*=\s*["']?([^;"'\s]+)/i)?.[1]||'utf-8';
   let value;try{value=new TextDecoder(charset).decode(raw);}catch{value=raw.toString('utf8');}
   (type==='text/plain'?plain:html).push(value);
  }
  for(const child of p.parts||[])walk(child,depth+1);
 }
 walk(root);
 return {plain:plain.join('\n\n'),html:html.join('\n'),attachments};
}
export function plainFallback(html){return html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]*>/g,' ');}
