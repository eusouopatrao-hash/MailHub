import assert from 'node:assert/strict';
import {test} from 'node:test';
import {canModifyMessage} from '../apps/desktop/mail-operation-state.js';

test('abrir durante sincronização permite marcar como lida sem liberar outras alterações',()=>{
 const state={inboxBusy:true,mailOperations:0,disconnectBusy:false};
 assert.equal(canModifyMessage('read',state),true);
 for(const action of ['unread','star','trash','archive'])assert.equal(canModifyMessage(action,state),false);
 assert.equal(canModifyMessage('read',{...state,mailOperations:1}),false);
 assert.equal(canModifyMessage('read',{...state,disconnectBusy:true}),false);
 assert.equal(canModifyMessage('unread',{...state,inboxBusy:false}),true);
});
