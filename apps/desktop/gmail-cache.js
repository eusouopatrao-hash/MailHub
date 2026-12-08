import { app,safeStorage } from 'electron';
import { readFile,writeFile,mkdir,rename,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash,randomBytes } from 'node:crypto';
import { folderIds, folderCacheKey } from './gmail-folders.js';
const dir=()=>join(app.getPath('userData'),'gmail-cache');
const path=key=>join(dir(),createHash('sha256').update(key).digest('hex')+'.bin');
export async function readCache(key,maxAge){
 try{if(!safeStorage.isEncryptionAvailable())return null;const v=JSON.parse(safeStorage.decryptString(await readFile(path(key))));return Date.now()-v.time<=maxAge?v.value:null;}catch{return null;}
}
export async function writeCache(key,value){
 if(!safeStorage.isEncryptionAvailable())return;
 const dest=path(key),tmp=dest+'.'+randomBytes(8).toString('hex')+'.tmp';
 await mkdir(dir(),{recursive:true});
 await writeFile(tmp,safeStorage.encryptString(JSON.stringify({time:Date.now(),value})));
 await rename(tmp,dest);
}

export async function clearAccountCache(email){await Promise.all(folderIds.map(folder=>rm(path(folderCacheKey(email,folder)),{force:true})));}
