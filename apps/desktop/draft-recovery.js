import {app,safeStorage} from 'electron';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const queues=new Map();
export function recovery(action,profile,data){
 if(typeof profile!=='string'||!profile.length||profile.length>128)throw Error('Perfil inválido');
 const dir=join(app.getPath('userData'),'draft-recovery');
 const file=join(dir,createHash('sha256').update(profile).digest('hex')+'.bin');
 const task=async()=>{
  if(!safeStorage.isEncryptionAvailable()||safeStorage.getSelectedStorageBackend?.()==='basic_text')throw Error('Armazenamento seguro indisponível');
  if(action==='clear'){await rm(file,{force:true});return null;}
  if(action==='read'){try{return JSON.parse(safeStorage.decryptString(await readFile(file)));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
  if(action!=='save'||!data||!['account','id','to','subject','body'].every(k=>typeof data[k]==='string')||data.account.length>254||data.id.length>128||data.to.length>1024||data.subject.length>200||data.body.length>100000)throw Error('Rascunho inválido');
  await mkdir(dir,{recursive:true});await writeFile(file+'.tmp',safeStorage.encryptString(JSON.stringify(data)),{mode:0o600});await rename(file+'.tmp',file);return null;
 };
 const p=(queues.get(file)||Promise.resolve()).catch(()=>{}).then(task);queues.set(file,p);return p.finally(()=>{if(queues.get(file)===p)queues.delete(file);});
}
