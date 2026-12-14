// Updating UNREAD on an opened message must not be rejected just because
// another account's inbox is syncing. Other mutations keep their existing guard.
export function canModifyMessage(action,{inboxBusy,mailOperations,disconnectBusy}){
 return !mailOperations&&!disconnectBusy&&(!inboxBusy||action==='read');
}
