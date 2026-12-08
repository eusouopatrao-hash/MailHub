// Fixed folder identifiers; no arbitrary Gmail query from renderer.
export const folderIds=Object.freeze(['inbox','sent','drafts','starred','spam','trash','archived']);
const labels=Object.freeze({inbox:'INBOX',sent:'SENT',drafts:'DRAFT',starred:'STARRED',spam:'SPAM',trash:'TRASH'});
export function folderQuery(folder){
 if(!folderIds.includes(folder)&&!/^label:Label_[A-Za-z0-9_-]{1,100}$/.test(folder))throw Error('Pasta Gmail inválida.');
 const params=new URLSearchParams({maxResults:'15',fields:'messages(id),nextPageToken'});
 if(folder==='archived')params.set('q','-in:inbox -in:sent -in:drafts -in:spam -in:trash');
 else params.set('labelIds',folder.startsWith('label:')?folder.slice(6):labels[folder]);
 if(folder==='spam'||folder==='trash')params.set('includeSpamTrash','true');
 return 'messages?'+params.toString();
}
export function folderCacheKey(email,folder){
 if(!folderIds.includes(folder)&&!/^label:Label_[A-Za-z0-9_-]{1,100}$/.test(folder))throw Error('Pasta Gmail inválida.');
 return folder+':'+email.toLowerCase();
}
