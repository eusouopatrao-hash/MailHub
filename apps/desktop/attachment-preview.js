const RASTER_LIMIT = 2_000_000;
const PDF_LIMIT = 8_000_000;
const RASTER_MIMES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

export function getPreviewLimit(mimeType) {
 if (mimeType === 'application/pdf') return PDF_LIMIT;
 return RASTER_MIMES.has(mimeType) ? RASTER_LIMIT : 0;
}

export function pdfPreview(bytes) {
 if (bytes.length > PDF_LIMIT || !/^%PDF-(?:1\.[0-7]|2\.0)(?:\r|\n)/.test(bytes.subarray(0, 9).toString('latin1'))) {
  throw Error('PDF inválido ou acima do limite de 8 MB.');
 }
 return bytes.toString('base64');
}
