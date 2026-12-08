import test from 'node:test';
import assert from 'node:assert/strict';
import {folderIds,folderQuery,folderCacheKey} from '../apps/desktop/gmail-folders.js';
test('folder query allowlist and spam/trash inclusion',()=>{for(const folder of folderIds){const p=new URLSearchParams(folderQuery(folder).split('?')[1]);assert.equal(p.get('maxResults'),'15');assert.equal(p.get('includeSpamTrash'),['spam','trash'].includes(folder)?'true':null);}assert.throws(()=>folderQuery('unknown'));assert.match(folderQuery('archived'),/q=/);});
test('cache separated by account and folder, inbox compatible',()=>{assert.equal(folderCacheKey('A@EXAMPLE.COM','inbox'),'inbox:a@example.com');assert.equal(new Set(folderIds.map(f=>folderCacheKey('a@example.com',f))).size,folderIds.length);assert.notEqual(folderCacheKey('a@example.com','sent'),folderCacheKey('b@example.com','sent'));});
