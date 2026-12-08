import test from 'node:test';import assert from 'node:assert/strict';import {parseMime,plainFallback} from '../apps/desktop/mail-mime.js';
const part=(mimeType,text)=>({mimeType,body:{data:Buffer.from(text).toString('base64url')}});
test('multipart preserves text and HTML separately',()=>{const r=parseMime({parts:[part('text/plain','Olá'),part('text/html','<b>Olá</b>'),{filename:'a.pdf',mimeType:'application/pdf',body:{attachmentId:'x',size:12}}]});assert.equal(r.plain,'Olá');assert.equal(r.html,'<b>Olá</b>');assert.equal(r.attachments[0].attachmentId,'x');});
test('inline content id is identified',()=>{const r=parseMime({mimeType:'image/png',headers:[{name:'Content-ID',value:'<abc>'}],body:{attachmentId:'x'}});assert.equal(r.attachments[0].contentId,'abc');assert.equal(r.attachments[0].inline,true);});
test('fallback removes script text',()=>assert.equal(plainFallback('<script>bad()</script><b>ok</b>').trim(),'ok'));
