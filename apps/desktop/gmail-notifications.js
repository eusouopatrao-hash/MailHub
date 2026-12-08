// Session-only baseline. Only successful live snapshots can produce alerts.
export function collectNewMail(seen,result,enabled){
 const alerts=[];
 for(const status of result.statuses||[]){
  if(status.state!=='synced')continue;
  const key=status.email.toLowerCase();
  const previous=seen.get(key);
  const messages=result.messages.filter(m=>m.account.toLowerCase()===key);
  const fresh=messages.filter(m=>m.unread&&previous&&!previous.has(m.id));
  const next=new Set(previous||[]);
  for(const m of messages)next.add(m.id);
  seen.set(key,next);
  if(enabled&&fresh.length)alerts.push({email:status.email,count:fresh.length});
 }
 return alerts;
}
