import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createStandardMail,imapOptions,publicStandardConfig,smtpOptions,validateStandardConfig} from '../apps/desktop/standard-mail.js';
import {confirmOutgoing} from '../apps/desktop/mail-outgoing.js';

const input={address:'tester@example.com',imapHost:'imap.example.com',smtpHost:'smtp.example.com',smtpPort:465,password:'Synthetic-only'};
const config=validateStandardConfig(input);

test('piloto exige TLS com certificado válido e não entrega a senha ao renderer',()=>{
 assert.deepEqual(publicStandardConfig(config),{address:input.address,imapHost:input.imapHost,smtpHost:input.smtpHost,smtpPort:465});
 assert.equal(imapOptions(config).secure,true);
 assert.equal(imapOptions(config).port,993);
 assert.ok(imapOptions(config).tls.rejectUnauthorized);
 assert.ok(smtpOptions(config).secure);
 assert.ok(smtpOptions({...config,smtpPort:587}).requireTLS);
 assert.equal(smtpOptions({...config,smtpPort:587}).secure,false);
 for(const change of [{smtpPort:25},{imapHost:'https://imap.example.com'},{imapHost:'127.0.0.1'},{smtpHost:'smtp@example.com'},{password:'\r\nfalso'}])assert.throws(()=>validateStandardConfig({...input,...change}));
});

function imapFixture({size=200,validity=42n}={}){
 const calls=[];
 const message={uid:9,size,internalDate:new Date('2026-12-14T10:00:00Z'),envelope:{subject:'Mensagem de teste',from:[{name:'Pessoa',address:'remetente@example.com'}]},flags:new Set()};
 const raw=Buffer.from('From: Pessoa <remetente@example.com>\r\nSubject: Mensagem de teste\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n<p>Texto do e-mail</p><img src="https://example.invalid/tracker">');
 return {calls,makeImap(options){assert.equal(options.port,993);return {
  on(){},mailbox:{exists:60,uidValidity:validity},async connect(){calls.push('connect');},close(){calls.push('close');},
  async getMailboxLock(folder,opts){assert.equal(folder,'INBOX');assert.equal(opts.readOnly,true);return {release:()=>calls.push('release')};},
  async *fetch(range){assert.equal(range,'36:60');yield {...message,uid:1,internalDate:new Date(0)};yield message;},
  async fetchOne(uid,fields,opts){assert.equal(uid,'9');assert.equal(opts.uid,true);calls.push(fields.source?'body':'metadata');return fields.source?{source:raw}:message;}
 };}};
}

test('lista os recentes em leitura, abre pelo UID, valida geração e não baixa e-mails grandes',async()=>{
 const stub=imapFixture(), gateway=createStandardMail({makeImap:stub.makeImap});
 const listed=await gateway.inbox(config);
 assert.deepEqual(listed.map(m=>m.uid),[9,1]);
 assert.equal(listed[0].validity,'42');
 const body=await gateway.read(config,9,'42');
 assert.match(body.body,/Texto do e-mail/);
 assert.equal(body.replyTo,'remetente@example.com');
 assert.equal(body.hasAttachments,false);
 await assert.rejects(gateway.read(config,9,'41'),/Entrada mudou/);
 const oversized=imapFixture({size:5_000_001});
 await assert.rejects(createStandardMail({makeImap:oversized.makeImap}).read(config,9,'42'),/acima do limite/);
 assert.ok(!oversized.calls.includes('body'));
 assert.equal(stub.calls.filter(a=>a==='close').length,3);
});

test('verificar SMTP não envia; cancelamento não transmite; confirmação envia só ao destinatário escolhido',async()=>{
 const stub=imapFixture();const calls=[];
 const gateway=createStandardMail({makeImap:stub.makeImap,makeSmtp(options){
  assert.ok(options.disableFileAccess&&options.disableUrlAccess);
  return {async verify(){calls.push('verify');},close(){calls.push('close');},async sendMail(data){calls.push(data);return {accepted:['destino@example.com']};}};
 }});
 await gateway.verify(config);
 assert.deepEqual(calls,['verify','close']);
 const to='destino@example.com', outgoing={account:config.address,to,subject:'Teste',body:'Texto'};
 const transmit=({raw})=>gateway.send(config,to,raw);
 assert.deepEqual(await confirmOutgoing(outgoing,()=>false,transmit),{sent:false,cancelled:true});
 assert.equal(calls.length,2);
 assert.deepEqual(await confirmOutgoing(outgoing,()=>true,transmit),{sent:true});
 assert.deepEqual(calls[2].envelope,{from:config.address,to:[to]});
 assert.match(calls[2].raw.toString(),/Subject: =\?UTF-8\?B\?/);
});
