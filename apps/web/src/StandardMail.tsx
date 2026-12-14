import {useEffect,useState,type FormEvent} from 'react';

type Config={address:string;imapHost:string;smtpHost:string;smtpPort:number};
type Row={uid:number;validity:string;subject:string;sender:string;date:number;unread:boolean;replyTo:string};
type Message=Omit<Row,'validity'>&{body:string;hasAttachments:boolean};
type Result={config?:Config|null;messages?:Row[];message?:Message;cancelled?:boolean;sent?:boolean;error?:string};
export type StandardMailAction=(action:string,profile:string,data?:unknown)=>Promise<Result>;
const blank={address:'',imapHost:'',smtpHost:'',smtpPort:465};
const hostinger={imapHost:'imap.hostinger.com',smtpHost:'smtp.hostinger.com',smtpPort:465};
const titan={imapHost:'imap.titan.email',smtpHost:'smtp.titan.email',smtpPort:465};

export default function StandardMail({profile,profileName,action,close}:{profile:string;profileName:string;action:StandardMailAction;close:()=>void}){
 const [config,setConfig]=useState<Config|null>(null);
 const [fields,setFields]=useState<Config>(blank);
 const [password,setPassword]=useState('');
 const [setup,setSetup]=useState(false);
 const [busy,setBusy]=useState(true);
 const [notice,setNotice]=useState('');
 const [messages,setMessages]=useState<Row[]|null>(null);
 const [current,setCurrent]=useState<Message|null>(null);
 const [compose,setCompose]=useState<{to:string;subject:string;body:string}|null>(null);

 function showError(e:unknown){
  const text=e instanceof Error?e.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/,''):'Operação não concluída.';
  setNotice(text);
 }
 useEffect(()=>{
  let live=true;
  void action('status',profile).then(r=>{if(live){setConfig(r.config??null);setFields(r.config??blank);setSetup(!r.config);}}).catch(e=>{if(live){showError(e);setSetup(true);}}).finally(()=>{if(live)setBusy(false);});
  return ()=>{live=false;};
 },[action,profile]);
 async function run(work:()=>Promise<void>){
  if(busy)return;
  setBusy(true);setNotice('');
  try{await work();}catch(e){showError(e);}finally{setBusy(false);}
 }
 const connect=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const secret=password;setPassword('');
  void run(async()=>{
   const r=await action('connect',profile,{...fields,address:fields.address.trim(),imapHost:fields.imapHost.trim(),smtpHost:fields.smtpHost.trim(),password:secret});
   if(r.cancelled)return;
   if(r.config){setConfig(r.config);setFields(r.config);setMessages(null);setCurrent(null);setCompose(null);setSetup(false);setNotice('IMAP e SMTP confirmados. Nenhum e-mail foi enviado.');}
  });
 };
 const refresh=()=>void run(async()=>{
  const r=await action('list',profile);
  setMessages(r.messages??[]);
  setCurrent(null);
 });
 const read=(row:Row)=>void run(async()=>{
  setCurrent(null);
  const r=await action('read',profile,{uid:row.uid,validity:row.validity});
  setCurrent(r.message??null);
 });
 const remove=()=>void run(async()=>{
  const r=await action('remove',profile);
  if(r.cancelled)return;
  setConfig(null);setFields(blank);setMessages(null);setCurrent(null);setCompose(null);setSetup(true);setNotice('Conta de teste removida deste perfil.');
 });
 const send=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(!compose)return;
  void run(async()=>{
   const r=await action('send',profile,{to:compose.to.trim(),subject:compose.subject,body:compose.body});
   if(r.cancelled){setNotice('Envio cancelado.');return;}
   if(!r.sent){setNotice(r.error||'Envio não confirmado.');return;}
   setCompose(null);setNotice('Mensagem aceita pelo servidor SMTP. Confira a entrega na conta de destino.');
  });
 };
 const tryClose=()=>{if(!busy&&(!compose||window.confirm('Descartar esta mensagem de teste?')))close();};
 return <div className="modal-backdrop"><section className="settings-card standard-mail" role="dialog" aria-modal="true" aria-labelledby="standard-mail-title">
  <div className="modal-head"><div><div className="eyebrow">PILOTO IMAP / SMTP</div><h2 id="standard-mail-title">Conta fora do Gmail</h2><p>Perfil: <strong>{profileName}</strong></p></div><button type="button" className="secondary-action" disabled={busy} onClick={tryClose}>Fechar</button></div>
  {busy&&<p role="status">Consultando…</p>}{notice&&<p role="status" className="standard-mail-notice">{notice}</p>}
  {setup&&<form onSubmit={connect}>
   <p>Use uma caixa de teste. A senha é salva de forma protegida neste computador e nunca precisa ser enviada pelo chat.</p>
   <div className="standard-mail-actions"><button type="button" className="secondary-action" disabled={busy} onClick={()=>setFields(f=>({...f,...hostinger}))}>Usar Hostinger Email</button><button type="button" className="secondary-action" disabled={busy} onClick={()=>setFields(f=>({...f,...titan}))}>Usar Titan</button></div>
   <label>Endereço da caixa<input type="email" required maxLength={254} disabled={busy} value={fields.address} onChange={e=>setFields({...fields,address:e.target.value})}/></label>
   <label>Servidor IMAP (TLS, porta 993)<input required maxLength={253} disabled={busy} value={fields.imapHost} onChange={e=>setFields({...fields,imapHost:e.target.value})}/></label>
   <label>Servidor SMTP<input required maxLength={253} disabled={busy} value={fields.smtpHost} onChange={e=>setFields({...fields,smtpHost:e.target.value})}/></label>
   <label>Porta SMTP<select aria-label="Porta SMTP" disabled={busy} value={fields.smtpPort} onChange={e=>setFields({...fields,smtpPort:Number(e.target.value)})}><option value={465}>465 · TLS</option><option value={587}>587 · STARTTLS obrigatório</option></select></label>
   <label>Senha da caixa<input type="password" autoComplete="off" required maxLength={2048} disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/></label>
   <div className="standard-mail-actions"><button className="primary-action" disabled={busy}>Testar e salvar conta</button>{config&&<button type="button" className="secondary-action" disabled={busy} onClick={()=>{setSetup(false);setPassword('');}}>Cancelar edição</button>}</div>
  </form>}
  {config&&!setup&&<>
   <p><strong>{config.address}</strong></p>
   <p>Entrada: até 25 mensagens, em texto. Este piloto não abre anexos e não altera o estado de leitura no servidor.</p>
   <div className="standard-mail-actions"><button type="button" className="primary-action" onClick={refresh} disabled={busy}>Atualizar Entrada IMAP</button><button type="button" className="secondary-action" disabled={busy||!!compose} onClick={()=>setCompose({to:'',subject:'',body:''})}>Nova mensagem SMTP</button><button type="button" className="secondary-action" disabled={busy||!!compose} onClick={()=>{setFields(config);setSetup(true);}}>Editar conexão</button><button type="button" className="secondary-action" disabled={busy||!!compose} onClick={remove}>Remover conta de teste</button></div>
   {compose&&<form onSubmit={send} className="standard-mail-compose">
    <h3>Mensagem de teste</h3>
    <p>De: {config.address}</p>
    <label>Para<input type="email" required disabled={busy} maxLength={254} value={compose.to} onChange={e=>setCompose({...compose,to:e.target.value})}/></label>
    <label>Assunto<input required disabled={busy} maxLength={200} value={compose.subject} onChange={e=>setCompose({...compose,subject:e.target.value})}/></label>
    <label>Mensagem<textarea required disabled={busy} rows={5} maxLength={100000} value={compose.body} onChange={e=>setCompose({...compose,body:e.target.value})}/></label>
    <div className="standard-mail-actions"><button className="primary-action" disabled={busy}>Enviar teste</button><button type="button" className="secondary-action" onClick={()=>setCompose(null)} disabled={busy}>Descartar composição</button></div>
   </form>}
   {messages?.length===0&&<p>Nenhuma mensagem na Entrada.</p>}
   {!!messages?.length&&<ul aria-label="Entrada IMAP">{messages.map(m=><li key={m.validity+':'+m.uid}><button className="secondary-action" disabled={busy} onClick={()=>read(m)}>{m.subject}<small>{m.sender}{m.date?' · '+new Date(m.date).toLocaleString('pt-BR'):''}</small></button></li>)}</ul>}
   {current&&<article aria-label="Mensagem IMAP"><h3>{current.subject}</h3><p>{current.sender}</p><div className="body-text">{current.body}</div>{current.hasAttachments&&<p>Para abrir os anexos, use o webmail do provedor.</p>}{current.replyTo&&<button type="button" className="secondary-action" disabled={busy||!!compose} onClick={()=>setCompose({to:current.replyTo,subject:(/^Re:/i.test(current.subject)?current.subject:'Re: '+current.subject).slice(0,200),body:''})}>Responder por SMTP</button>}</article>}
  </>}
 </section></div>;
}
