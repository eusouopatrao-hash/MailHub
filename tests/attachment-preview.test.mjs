import test from 'node:test';
import assert from 'node:assert/strict';
import {attachmentPreviewKind,pdfPreview} from '../apps/desktop/attachment-preview.js';

import {parseMime} from '../apps/desktop/mail-mime.js';
import {attachmentMime} from '../apps/desktop/mail-outgoing.js';

test('preview allowlist separates PDF from raster and never supports HTML or SVG', () => {
 assert.equal(attachmentPreviewKind('application/pdf','relatorio.pdf',8_000_000),'pdf');
 assert.equal(attachmentPreviewKind('application/pdf','relatorio.pdf',8_000_001),undefined);
 for(const type of ['image/png','image/jpeg','image/gif','image/webp'])assert.equal(attachmentPreviewKind(type,'image',2_000_000),'image');
 for(const type of ['image/svg+xml','text/html','application/zip'])assert.equal(attachmentPreviewKind(type,'falso.pdf',1),undefined);
 for(const type of ['application/octet-stream',undefined])assert.equal(attachmentPreviewKind(type,'qualquer.bin',1),undefined);
});

test('PDF preview transports bytes, never a navigable URL', () => {
 for(const header of ['%PDF-1.7\n','%PDF-2.0\r\n']){
  const bytes=Buffer.concat([Buffer.from(header),Buffer.from([0,255,65])]);
  assert.deepEqual(Buffer.from(pdfPreview(bytes),'base64'),bytes);
 }
});

test('PDF preview rejects wrong signatures and oversized bodies', () => {
 for(const bytes of [Buffer.from('<html>'),Buffer.from('%PDF-1.7garbage'),Buffer.from([165,80,68,70,45,49,46,55,10])]){
  assert.throws(()=>pdfPreview(bytes),/PDF inválido/);
 }
 const tooLarge=Buffer.alloc(8_000_001);
 tooLarge.write('%PDF-1.7\n');
 assert.throws(()=>pdfPreview(tooLarge),/8 MB/);
});

test('legacy generic Gmail attachment named PDF is discoverable, but still needs a PDF header', () => {
 const name='pedido-assinado.PDF';
 const {attachments:[a]}=parseMime({mimeType:'multipart/mixed',parts:[
  {partId:'1',filename:name,mimeType:'application/octet-stream',body:{size:15_500,attachmentId:'abc'}},
 ]});
 assert.equal(attachmentPreviewKind(a.mimeType,a.name,a.size),'pdf');
 assert.equal(attachmentPreviewKind(undefined,name,a.size),'pdf');
 assert.throws(()=>pdfPreview(Buffer.from('<html>not a PDF</html>')),/PDF inválido/);
 assert.equal(Buffer.from(pdfPreview(Buffer.from('%PDF-1.7\n')),'base64').toString(),'%PDF-1.7\n');
});

test('new outgoing PDFs are declared as PDF only when name and header match', () => {
 const good={name:'pedido.pdf',data:Buffer.from('%PDF-1.7\n').toString('base64')};
 assert.ok(attachmentMime('body',[good]).includes('Content-Type: application/pdf'));
 const fake={name:good.name,data:Buffer.from('not a PDF').toString('base64')};
 assert.ok(attachmentMime('body',[fake]).includes('Content-Type: application/octet-stream'));
 assert.ok(attachmentMime('body',[{...good,name:'dados.bin'}]).includes('Content-Type: application/octet-stream'));
});
