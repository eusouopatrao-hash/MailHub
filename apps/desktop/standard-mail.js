import {ImapFlow} from 'imapflow';
import nodemailer from 'nodemailer';
import {simpleParser} from 'mailparser';

const email=/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const host=/^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const MAX_MESSAGE=5_000_000;
export function validateStandardConfig(input){
 const {address,imapHost,smtpHost,smtpPort,password}=input??{};
 if(typeof address!=='string'||address.length>254||!email.test(address)||[imapHost,smtpHost].some(value=>typeof value!=='string'||!host.test(value))||![465,587].includes(smtpPort)||typeof password!=='string'||password.length<1||password.length>2048||/[\x00\r\n]/.test(password))throw Error('Informe um e-mail, os dois servidores TLS e a senha da caixa.');
 return {address,imapHost:imapHost.toLowerCase(),smtpHost:smtpHost.toLowerCase(),smtpPort,password};
}
export const publicStandardConfig=({address,imapHost,smtpHost,smtpPort})=>({address,imapHost,smtpHost,smtpPort});

const tls={rejectUnauthorized:true,minVersion:'TLSv1.2'};
const auth=c=>({user:c.address,pass:c.password});
export const imapOptions=c=>({host:c.imapHost,port:993,secure:true,auth:auth(c),tls:{...tls,servername:c.imapHost},logger:false,disableAutoIdle:true,connectionTimeout:12_000,greetingTimeout:12_000,socketTimeout:20_000});
export const smtpOptions=c=>({host:c.smtpHost,port:c.smtpPort,secure:c.smtpPort===465,requireTLS:c.smtpPort===587,auth:auth(c),tls:{...tls,servername:c.smtpHost},logger:false,debug:false,connectionTimeout:12_000,greetingTimeout:12_000,socketTimeout:20_000,disableFileAccess:true,disableUrlAccess:true});
function connectionHint(error){
 if(error?.authenticationFailed||error?.code==='EAUTH')return 'O servidor recusou o login. Verifique o endereço e a senha da caixa.';
 if(/CERT|TLS|SSL/.test(String(error?.code||'')))return 'Não foi possível confirmar a conexão TLS. Confira o nome do servidor e o certificado.';
 return 'Verifique o servidor, a porta e a conexão.';
}
const short=(value,limit=400)=>String(value??'').slice(0,limit);
function messageMeta(m){
 const from=m.envelope?.from?.[0];
 const replyAddress=m.envelope?.replyTo?.[0]?.address||from?.address||'';
 return {uid:m.uid,subject:short(m.envelope?.subject)||'(Sem assunto)',sender:short(from?.name?from.name+' <'+from.address+'>':from?.address)||'(Remetente desconhecido)',replyTo:email.test(replyAddress)&&replyAddress.length<=254?replyAddress:'',date:Number(m.internalDate||m.envelope?.date)||0,unread:!m.flags?.has('\\Seen')};
}

export function createStandardMail({makeImap=options=>new ImapFlow(options),makeSmtp=options=>nodemailer.createTransport(options),parse=simpleParser}={}){
 async function withInbox(config,work){
  const client=makeImap(imapOptions(config));
  let lock;
  client.on('error',()=>{}); // Stopped sockets must not emit unhandled errors.
  try{
   await client.connect();
   lock=await client.getMailboxLock('INBOX',{readOnly:true});
   return await work(client);
  }finally{
   lock?.release();
   client.close();
  }
 }
 async function verify(config){
  try{await withInbox(config,()=>{});}catch(e){throw Error('IMAP: '+connectionHint(e));}
  const transport=makeSmtp(smtpOptions(config));
  try{await transport.verify();}catch(e){throw Error('SMTP: '+connectionHint(e));}
  finally{transport.close();}
 }
 async function inbox(config){
  try{return await withInbox(config,async client=>{
   const validity=String(client.mailbox.uidValidity);
   const total=client.mailbox.exists;
   const messages=[];
   if(total>0)for await(const m of client.fetch(Math.max(total-24,1)+':'+total,{uid:true,envelope:true,internalDate:true,flags:true})){
    messages.push({...messageMeta(m),validity});
   }
   return messages.sort((a,b)=>b.date-a.date||b.uid-a.uid);
  });}catch(e){throw Error('Não foi possível consultar a Entrada por IMAP. '+connectionHint(e));}
 }
 async function read(config,uid,validity){
  if(!Number.isSafeInteger(uid)||uid<1||uid>0xffffffff||typeof validity!=='string'||!/^\d{1,20}$/.test(validity))throw Error('Mensagem inválida. Atualize a Entrada.');
  let details;
  try{details=await withInbox(config,async client=>{
   if(String(client.mailbox.uidValidity)!==validity)return {error:'A Entrada mudou. Atualize a lista antes de abrir.'};
   const id=String(uid);
   const meta=await client.fetchOne(id,{uid:true,size:true,envelope:true,internalDate:true,flags:true},{uid:true});
   if(!meta)return {error:'Mensagem não localizada. Atualize a Entrada.'};
   if(!Number.isSafeInteger(meta.size)||meta.size>MAX_MESSAGE)return {error:'Mensagem acima do limite de 5 MB deste piloto. Abra no webmail.'};
   const row=await client.fetchOne(id,{uid:true,source:{start:0,maxLength:MAX_MESSAGE+1}},{uid:true});
   if(!Buffer.isBuffer(row?.source)||row.source.length>MAX_MESSAGE)return {error:'O corpo da mensagem não pôde ser carregado.'};
   return {...messageMeta(meta),source:row.source};
  });}catch(e){throw Error('Não foi possível abrir a mensagem por IMAP. '+connectionHint(e));}
  if(details.error)throw Error(details.error);
  const {source,...meta}=details;
  let parsed;
  try{parsed=await parse(source,{skipHtmlToText:false,skipTextToHtml:true,skipImageLinks:true});}catch{throw Error('Não foi possível ler o conteúdo. Abra a mensagem no webmail.');}
  return {...meta,body:short(parsed.text,120_000)||'(Sem conteúdo em texto.)',hasAttachments:Boolean(parsed.attachments?.length)};
 }
 async function send(config,to,raw){
  if(typeof to!=='string'||to.length>254||!email.test(to))return {sent:false,error:'Destinatário inválido.'};
  const transport=makeSmtp(smtpOptions(config));
  try{
   const info=await transport.sendMail({envelope:{from:config.address,to:[to]},raw:Buffer.from(raw,'base64url')});
   return info.accepted?.length===1?{sent:true}:{sent:false,error:'O SMTP não confirmou o envio. Confira com o destinatário antes de tentar novamente.'};
  }catch(e){
   if(e?.code==='EAUTH'||e?.code==='EENVELOPE')return {sent:false,error:'O SMTP recusou a solicitação. Confira o login e o destinatário.'};
   return {sent:false,error:'Envio não confirmado pelo SMTP. Confira com o destinatário antes de tentar novamente.'};
  }finally{transport.close();}
 }
 return {verify,inbox,read,send};
}
