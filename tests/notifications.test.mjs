import test from 'node:test';
import assert from 'node:assert/strict';
import {collectNewMail} from '../apps/desktop/gmail-notifications.js';
const snapshot=(ids,state='synced')=>({statuses:[{email:'a@example.com',state}],messages:ids.map(id=>({account:'a@example.com',id,unread:true}))});
test('baseline, deduplication and disabled notifications',()=>{const seen=new Map();assert.deepEqual(collectNewMail(seen,snapshot(['1']),true),[]);assert.deepEqual(collectNewMail(seen,snapshot(['1','2']),true),[{email:'a@example.com',count:1}]);assert.deepEqual(collectNewMail(seen,snapshot(['2']),true),[]);assert.deepEqual(collectNewMail(seen,snapshot(['3']),false),[]);assert.deepEqual(collectNewMail(seen,snapshot(['3']),true),[]);});
test('cache and partial results never trigger notifications',()=>{const seen=new Map();collectNewMail(seen,snapshot(['1']),true);assert.deepEqual(collectNewMail(seen,snapshot(['2'],'offline'),true),[]);assert.deepEqual(collectNewMail(seen,snapshot(['2'],'partial'),true),[]);assert.deepEqual(collectNewMail(seen,snapshot(['2']),true),[{email:'a@example.com',count:1}]);});
