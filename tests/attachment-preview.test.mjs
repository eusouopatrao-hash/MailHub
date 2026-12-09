import test from 'node:test';
import assert from 'node:assert/strict';
import {getPreviewLimit,pdfPreview} from '../apps/desktop/attachment-preview.js';

test('preview allowlist separates PDF from raster and never supports HTML or SVG', () => {
 assert.equal(getPreviewLimit('application/pdf'),8_000_000);
 for(const type of ['image/png','image/jpeg','image/gif','image/webp'])assert.equal(getPreviewLimit(type),2_000_000);
 for(const type of ['image/svg+xml','text/html','application/octet-stream',undefined])assert.equal(getPreviewLimit(type),0);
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
