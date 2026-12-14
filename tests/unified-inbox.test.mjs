import {test} from 'node:test';
import assert from 'node:assert/strict';
import {folderPageCursors,mailboxMessageKey,mergeFolderMessages,updateFolderCursors} from '../apps/web/src/inbox-list.mjs';

const emails=Array.from({length:6},(_,i)=>`caixa${i+1}@example.com`);
const at=Date.UTC(2026,11,14,12);
const make=(account,gmailId,minutes,extra={})=>({account,gmailId,gmailFolder:'inbox',receivedAt:at+minutes*60000,...extra});
const keys=rows=>rows.map(m=>[m.account,m.gmailId]);
const first=emails.map((email,i)=>make(email,'first',-i));

test('seis caixas: paginação incorpora horários intercalados sem duplicar nem confundir IDs entre contas',()=>{
 const old=mergeFolderMessages([],first,'inbox',emails,false);
 const more=[make(emails[0],'second',-3.5),make(emails[1],'second',-24*60),make(emails[2],'first',-2,{unread:false})];
 const merged=mergeFolderMessages(old,more,'inbox',emails,true);
 assert.equal(new Set(merged.map(m=>mailboxMessageKey(m.account,m.gmailId))).size,8);
 assert.deepEqual(keys(merged),[...keys(first.slice(0,4)),[emails[0],'second'],...keys(first.slice(4)),[emails[1],'second']]);
 assert.equal(merged.find(m=>m.account===emails[2]).unread,false);
 const refreshed=mergeFolderMessages(merged,[...first,make(emails[5],'new',1)],'inbox',emails,true);
 assert.equal(refreshed[0].gmailId,'new');
 assert.ok(refreshed.some(m=>m.gmailId==='second'));
 assert.equal(refreshed.length,9);
});

test('empates ficam estáveis; atualização completa troca o primeiro lote e não mistura perfis',()=>{
 const otherProfile='trabalho@example.com';
 const archived=make(emails[0],'archived',-90,{gmailFolder:'archived'});
 const tied=[make(emails[4],'b',0),make(emails[4],'a',0),make(emails[0],'b',0)];
 const old=[...first,archived,make(otherProfile,'other-profile',0)];
 const refreshed=mergeFolderMessages(old,[...tied,make(otherProfile,'out-of-scope',0)],'inbox',emails,false);
 assert.deepEqual(keys(refreshed),[[emails[0],'b'],[emails[4],'a'],[emails[4],'b'],[emails[0],'archived']]);
 assert.deepEqual(keys(mergeFolderMessages(old,[...tied].reverse(),'inbox',emails,false)),keys(refreshed));
});

test('paginar uma conta não consome as páginas das outras nem oferece página inexistente',()=>{
 const cursors={[emails[0]]:'A2',[emails[1]]:'B2','elsewhere@example.com':'X2'};
 assert.deepEqual(folderPageCursors(cursors,emails,emails[0].toUpperCase()),{[emails[0]]:'A2'});
 assert.deepEqual(folderPageCursors(cursors,emails,emails[5]),{});
 assert.deepEqual(folderPageCursors(cursors,emails,'Todas'),{[emails[0]]:'A2',[emails[1]]:'B2'});
 assert.deepEqual(updateFolderCursors(cursors,{[emails[0]]:'A3'},{[emails[0]]:'A2'}),{...cursors,[emails[0]]:'A3'});
 assert.deepEqual(updateFolderCursors(cursors,{},{[emails[0]]:'A2'}),{[emails[1]]:'B2','elsewhere@example.com':'X2'});
 assert.deepEqual(updateFolderCursors(cursors,{}),{});
});
