const emailKey=value=>typeof value==='string'?value.trim().toLowerCase():'';
const emailPattern=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function linkableAccounts(existing,authorized){
 const taken=new Set(existing.map(account=>emailKey(account.name)));
 const emails=[];
 for(const email of authorized){
  const key=emailKey(email);
  if(!emailPattern.test(key)||taken.has(key))continue;
  taken.add(key);
  emails.push(key);
 }
 return emails;
}

export function linkSelectedAccounts(existing,authorized,selected,color){
 const chosen=new Set(selected.map(emailKey));
 const additions=linkableAccounts(existing,authorized).filter(email=>chosen.has(email));
 if(!additions.length)return existing;
 return [...existing,...additions.map(name=>({name,tag:name.slice(0,1).toUpperCase(),color}))];
}
