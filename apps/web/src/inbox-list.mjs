// Gmail IDs belong to a mailbox, not to the unified inbox.
export const mailboxMessageKey=(account,id)=>JSON.stringify([account.toLowerCase(),id]);

export function mergeFolderMessages(previous,incoming,folder,emails,keepPrevious){
 const allowed=new Set(emails.map(email=>email.toLowerCase()));
 const combined=new Map();
 for(const m of incoming){
  if(m.gmailId&&m.gmailFolder===folder&&allowed.has(m.account.toLowerCase())){
   combined.set(mailboxMessageKey(m.account,m.gmailId),m);
  }
 }
 if(keepPrevious)for(const m of previous){
  if(!m.gmailId||m.gmailFolder!==folder||!allowed.has(m.account.toLowerCase()))continue;
  const key=mailboxMessageKey(m.account,m.gmailId);
  if(!combined.has(key))combined.set(key,m);
 }
 const compareKey=(a,b)=>a<b?-1:a>b?1:0;
 const ordered=[...combined].sort(([keyA,a],[keyB,b])=>(b.receivedAt??0)-(a.receivedAt??0)||compareKey(keyA,keyB)).map(([,m])=>m);
 const other=previous.filter(m=>m.gmailId&&m.gmailFolder!==folder);
 return [...ordered,...other].slice(0,6000);
}

export function folderPageCursors(cursors,emails,selectedAccount){
 const allowed=new Set(emails.map(email=>email.toLowerCase()));
 const account=selectedAccount.toLowerCase();
 return Object.fromEntries(Object.entries(cursors||{}).filter(([email])=>allowed.has(email)&&(selectedAccount==='Todas'||email===account)));
}

export function updateFolderCursors(previous,returned,requested){
 if(!requested)return returned;
 const untouched=Object.entries(previous||{}).filter(([email])=>!Object.hasOwn(requested,email));
 return {...Object.fromEntries(untouched),...returned};
}
