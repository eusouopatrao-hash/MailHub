import test from 'node:test';import assert from 'node:assert/strict';import {responseJson} from '../apps/desktop/gmail-json.js';
test('resposta vazia identifica etapa',async()=>{await assert.rejects(responseJson(new Response(''),'Gmail listagem'),/Gmail listagem.*resposta vazia/);});
test('GET pode repetir uma vez',async()=>{let n=0;assert.deepEqual(await responseJson(new Response(''),'Gmail',{retry:async()=>{n++;return new Response('{"messages":[]}');}}),{messages:[]});assert.equal(n,1);});
test('HTTP 403 não repete',async()=>{await assert.rejects(responseJson(new Response('',{status:403}),'Google',{retry:()=>{throw Error('retry indevido');}}),/HTTP 403/);});

test('204 em listagem retorna lista vazia sem repetir',async()=>{assert.deepEqual(await responseJson(new Response(null,{status:204}),'Gmail listagem',{empty204:{messages:[]},retry:()=>{throw Error('retry indevido');}}),{messages:[]});});
test('204 em OAuth continua sendo erro',async()=>{await assert.rejects(responseJson(new Response(null,{status:204}),'OAuth'),/resposta vazia/);});
