import assert from 'node:assert/strict';
import {test} from 'node:test';
import {draftMime, readDraftMessage, runDraftOperation} from '../apps/desktop/draft-message.js';

const account='origem@example.com';
const to='destino@example.com';
const subject='Rascunho com PDF';
const name='Proposta técnica.pdf';
const pdf=Buffer.from('%PDF-1.7\n% dados de teste \x00\xff\n%%EOF','latin1');
const attachment={name,data:pdf.toString('base64')};
const asHeader=(name,value)=>({name,value});
const attachmentPart={mimeType:'application/pdf',filename:name,headers:[asHeader('Content-Disposition','attachment')],body:{size:pdf.length,attachmentId:'ATT_123'}};
function plain(body='Texto de teste'){
 return {mimeType:'text/plain',headers:[asHeader('Content-Type','text/plain; charset=UTF-8')],body:{data:Buffer.from(body).toString('base64url')}};
}
function message(parts=[plain(),attachmentPart]){
 return {id:'MSG_1',payload:{mimeType:'multipart/mixed',headers:[asHeader('Subject','=?UTF-8?B?'+Buffer.from(subject).toString('base64')+'?='),asHeader('To',to),asHeader('From',account)],parts}};
}
function checkMime(raw,body){
 const mime=Buffer.from(raw,'base64url').toString();
 assert.match(mime,/Content-Type: multipart\/mixed/);
 assert.match(mime,/Content-Type: application\/pdf/);
 assert.match(mime,/filename\*=UTF-8''Proposta%20t%C3%A9cnica.pdf/);
 const parts=mime.split(/\r\n--mailhub_[a-f0-9]{36}/);
 const bytes=part=>Buffer.from(part.split('\r\n\r\n')[1].trim(),'base64');
 assert.equal(bytes(parts[1]).toString(),body);
 assert.deepEqual(bytes(parts[2]),pdf);
}

test('cria rascunho MIME, reabre o PDF do Gmail, edita o mesmo ID e envia',async()=>{
 const history=[];
 let savedRaw='';
 const req=async(path,method='GET',body)=>{
  history.push([method,path]);
  if(path==='drafts'){savedRaw=body.message.raw;return {id:'DRAFT_1'};}
  if(path==='drafts?maxResults=100')return {drafts:[{id:'DRAFT_1',message:{id:'MSG_1'}}]};
  if(path==='drafts/DRAFT_1?format=full')return {message:message()};
  if(path==='messages/MSG_1/attachments/ATT_123')return {data:pdf.toString('base64url')};
  if(path==='drafts/DRAFT_1'){savedRaw=body.message.raw;return {id:'DRAFT_1'};}
  if(path==='drafts/send'){assert.deepEqual(body,{id:'DRAFT_1'});checkMime(savedRaw,'Editado');return {id:'SENT_1'};}
  assert.fail('Requisição não esperada '+path);
 };
 const saved=await runDraftOperation('save',{account,to,subject,body:'Texto de teste',attachments:[attachment]},req);
 assert.equal(saved.id,'DRAFT_1');
 checkMime(savedRaw,'Texto de teste');
 const opened=await runDraftOperation('open',{account,id:'MSG_1'},req);
 assert.deepEqual(opened,{id:saved.id,to,subject,body:'Texto de teste',attachments:[attachment]});
 assert.deepEqual(await runDraftOperation('resume',{account,id:saved.id},req),opened);
 await runDraftOperation('save',{account,...opened,body:'Editado'},req);
 assert.deepEqual(await runDraftOperation('send',{account,id:saved.id},req),{sent:true});
 assert.deepEqual(history,[['POST','drafts'],['GET','drafts?maxResults=100'],['GET','drafts/DRAFT_1?format=full'],['GET','messages/MSG_1/attachments/ATT_123'],['GET','drafts/DRAFT_1?format=full'],['GET','messages/MSG_1/attachments/ATT_123'],['PUT','drafts/DRAFT_1'],['POST','drafts/send']]);
});

test('rascunhos antigos sem anexo continuam editáveis e a remoção explícita gera apenas texto',async()=>{
 const raw=Buffer.from(draftMime({account,to:'',subject:'',body:'Só texto',attachments:[]}),'base64url').toString();
 assert.match(raw,/Content-Type: text\/plain/);
 assert.doesNotMatch(raw,/multipart\/mixed|\r\nTo:/);
 const result=await readDraftMessage({payload:plain('Só texto')},()=>assert.fail('Não baixar'),account);
 assert.deepEqual(result,{to:'',subject:'',body:'Só texto',attachments:[]});
});

test('lê anexo que veio no próprio corpo e rejeita arquivo remoto truncado',async()=>{
 const payload=message([plain(),{...attachmentPart,body:{size:pdf.length,data:pdf.toString('base64url')}}]);
 assert.deepEqual((await readDraftMessage(payload,()=>assert.fail('Não baixar'),account)).attachments,[attachment]);
 await assert.rejects(readDraftMessage(message(),async()=>({data:'WA'}),account),/tamanho do anexo/);
});

test('bloqueia rascunho complexo, anexo inline, arquivo acima do limite ou arquivo incompatível sem sobrescrever',async()=>{
 const never=()=>assert.fail('Não deve executar requisição adicional');
 for(const parts of [
  [{...plain(),mimeType:'text/html'},attachmentPart],
  [plain(),{...attachmentPart,body:{size:10000001,attachmentId:'ATT_123'}}],
  [plain(),{...attachmentPart,headers:[asHeader('Content-Disposition','inline')]}],
  [plain(),{...attachmentPart,filename:'../teste.pdf',body:{size:pdf.length,data:pdf.toString('base64url')}}],
  [plain(),...Array(11).fill(attachmentPart)]
 ])await assert.rejects(readDraftMessage(message(parts),never,account),/não suportado|Anexo inválido/);
 await assert.rejects(runDraftOperation('save',{account,to,subject,body:'Teste',attachments:Array(11).fill(attachment)},never),/10 anexos/);
 const multiple=message();
 multiple.payload.headers.push(asHeader('Cc','arquivo@example.com'));
 await assert.rejects(readDraftMessage(multiple,never,account),/não suportado/);
});
