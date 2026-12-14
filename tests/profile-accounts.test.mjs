import assert from 'node:assert/strict';
import {test} from 'node:test';
import {linkableAccounts,linkSelectedAccounts} from '../apps/web/src/profile-accounts.mjs';

const authorized=Array.from({length:6},(_,i)=>`conta${i+1}@example.com`);
const member=name=>({name,tag:'A',color:'#111111'});

test('mostra apenas contas autorizadas não vinculadas ao perfil, sem repetir caixa por diferenças de maiúsculas',()=>{
 const existing=[member(authorized[0].toUpperCase())];
 assert.deepEqual(linkableAccounts(existing,[...authorized,authorized[1].toUpperCase(),' inválido ']),authorized.slice(1));
});

test('vincula só as contas escolhidas e autorizadas, preserva o perfil original e não duplica ao repetir',()=>{
 const original=[member(authorized[0])];
 const other=[member(authorized[3])];
 const input=[authorized[1].toUpperCase(),authorized[4],'nao-autorizada@example.com',authorized[1]];
 const next=linkSelectedAccounts(original,authorized,input,'#222222');
 assert.deepEqual(next.map(a=>a.name),[authorized[0],authorized[1],authorized[4]]);
 assert.deepEqual(original,[member(authorized[0])]);
 assert.deepEqual(other,[member(authorized[3])]);
 assert.equal(linkSelectedAccounts(next,authorized,input,'#222222'),next);
 assert.equal(linkSelectedAccounts(original,authorized,[],'#222222'),original);
});
