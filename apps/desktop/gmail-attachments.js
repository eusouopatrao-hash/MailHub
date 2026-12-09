import {attachmentPreview,pdfPreview} from './attachment-preview.js';
import {rasterData} from './mail-inline.js';
import {googleAccessToken} from './google-oauth.js';
import {responseJson} from './gmail-json.js';
import {dialog} from 'electron';
import {writeFile} from 'node:fs/promises';
export async function downloadAttachment(win,email,id,partId,preview=false){
 if(typeof email!=='string'||email.length>254||typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id)||typeof partId!=='string'||partId.length>128)throw Error('Anexo inválido.');
 const token=await googleAccessToken(email);
 const base='https://gmail.googleapis.com/gmail/v1/users/me/messages/'+encodeURIComponent(id);
 async function get(url){return responseJson(await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)}),'Gmail anexo');}
 const m=await get(base+'?format=full');let found;
 function walk(p,depth=0){if(!p||depth>30)return;if(p.partId===partId&&(p.filename||p.body?.attachmentId))found=p;for(const c of p.parts||[])walk(c,depth+1);}
 walk(m.payload);if(!found)throw Error('Anexo não localizado.');
 if(found.body?.size>25000000)throw Error('Anexo acima do limite de 25 MB.');
 const name=(found.filename||'anexo').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,180)||'anexo';
 const candidate=preview?attachmentPreview(found.mimeType,found.filename):null;
 const previewLimit=candidate?.limit||0;
 let choice;if(preview){if(!previewLimit||found.body?.size>previewLimit)throw Error('Prévia indisponível para este formato ou tamanho.');}else{choice=await dialog.showSaveDialog(win,{title:'Salvar anexo',defaultPath:name});if(choice.canceled||!choice.filePath)return {cancelled:true};}
 const aid=found.body?.attachmentId;
 if(aid&&!/^[A-Za-z0-9_-]{1,4096}$/.test(aid))throw Error('Identificador inválido.');
 const data=aid?(await get(base+'/attachments/'+encodeURIComponent(aid))).data:found.body?.data;
 if(typeof data!=='string'||data.length>(preview?Math.ceil(previewLimit/3)*4:34000000))throw Error('Conteúdo inválido ou acima do limite.');
 const bytes=Buffer.from(data,'base64url');if(bytes.length>25000000||typeof found.body?.size==='number'&&bytes.length!==found.body.size)throw Error('Tamanho do anexo não confere.');
 if(preview){
  if(candidate?.kind==='pdf')return {kind:'pdf',data:pdfPreview(bytes),name};
  const url=rasterData(candidate?.mime,data);
  if(!url)throw Error('Imagem inválida ou acima do limite.');
  return {kind:'image',url,name};
 }
 await writeFile(choice.filePath,bytes,{flag:'wx'});return {saved:true};
}
