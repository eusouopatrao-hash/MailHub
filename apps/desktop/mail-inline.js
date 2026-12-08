// Only raster formats with matching signatures; never SVG or remote URLs.
export function rasterData(type,data){
 if(typeof data!=='string'||data.length>2800000)return null;
 const b=Buffer.from(data,'base64url');
 if(!b.length||b.length>2000000)return null;
 const png=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 const jpg=b[0]===255&&b[1]===216&&b[2]===255;
 const gif=['GIF87a','GIF89a'].includes(b.subarray(0,6).toString());
 const webp=b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP';
 if(!({'image/png':png,'image/jpeg':jpg,'image/gif':gif,'image/webp':webp})[type])return null;
 return 'data:'+type+';base64,'+b.toString('base64');
}
export async function inlineImages(parts,fetchPart){
 const images=[];let budget=4000000;
 for(const p of parts.filter(p=>p.inline&&p.contentId).slice(0,12)){
  if(!['image/png','image/jpeg','image/gif','image/webp'].includes(p.mimeType)||p.size>2000000||p.size>budget)continue;
  try{const data=p.data||await fetchPart(p.attachmentId);const url=rasterData(p.mimeType,data);if(url&&url.length<=budget){images.push({cid:p.contentId,url});budget-=url.length;}}catch{}
 }
 return images;
}
