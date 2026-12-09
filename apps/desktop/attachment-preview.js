const RASTER_LIMIT = 2_000_000;
const PDF_LIMIT = 8_000_000;
const RASTER_MIMES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

export function attachmentPreview(mimeType, filename) {
 const mime=typeof mimeType==='string'?mimeType.split(';',1)[0].trim().toLowerCase():'';
 const generic=!mime||mime==='application/octet-stream';
 if (mime==='application/pdf'||(generic&&/\.pdf$/i.test(filename||''))) return {kind:'pdf',limit:PDF_LIMIT};
 return RASTER_MIMES.has(mime)?{kind:'image',limit:RASTER_LIMIT,mime}:null;
}

export function attachmentPreviewKind(mimeType, filename, size) {
 const candidate=attachmentPreview(mimeType,filename);
 return candidate&&Number.isFinite(size)&&size>=0&&size<=candidate.limit?candidate.kind:undefined;
}

export function hasPdfHeader(bytes) {
 return /^%PDF-(?:1\.[0-7]|2\.0)(?:\r|\n)/.test(bytes.subarray(0,9).toString('latin1'));
}

export function pdfPreview(bytes) {
 if (bytes.length > PDF_LIMIT || !hasPdfHeader(bytes)) {
  throw Error('PDF inválido ou acima do limite de 8 MB.');
 }
 return bytes.toString('base64');
}
