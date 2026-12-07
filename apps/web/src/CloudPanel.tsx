import { useState } from 'react';
const url='https://hxiyffihoirngyurwxtx.supabase.co';
const key='sb_publishable_CuGXOFlAgZvziFVewT1LdA_ONC7L0Qv';
type Session={access_token:string;user:{id:string;email?:string}};
async function request(path:string, body:unknown, token?:string){
 const response=await fetch(url+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
 if(!response.ok)throw new Error('Operação não concluída (HTTP '+response.status+'). Confira os dados e tente novamente.');
 return response.status===204?null:response.json();
}
export default function CloudPanel(){
 const [open,setOpen]=useState(false);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [session,setSession]=useState<Session|null>(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 async function act(mode:'login'|'signup'|'logout'){
  setBusy(true);setNotice('');
  try{
   if(mode==='logout'){if(session)await request('/auth/v1/logout',{},session.access_token);setSession(null);setNotice('Sessão encerrada.');}
   else {
    const data=await request(mode==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup',{email:email.trim(),password});
    if(data?.access_token&&data?.user?.id){setSession({access_token:data.access_token,user:data.user});setNotice('Autenticação concluída.');}
    else setNotice('Confira seu e-mail para confirmar o cadastro antes de entrar.');
   }
  }catch(e){setNotice(e instanceof Error?e.message:'Falha de conexão.');}
  finally{setPassword('');setBusy(false);}
 }
 return <><button className="icon-button" title="Conta MailHub" onClick={()=>setOpen(true)}>{session?'Conectado':'Entrar'}</button>{open&&<div className="modal-backdrop"><section className="settings-card"><div className="modal-head"><h2>Conta MailHub</h2><button className="icon-button" onClick={()=>setOpen(false)}>Fechar</button></div>{session?<><p>{session.user.email}</p><button disabled={busy} className="primary-action" onClick={()=>void act('logout')}>Sair</button></>:<><label>E-mail<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Senha<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary-action" disabled={busy||!email||!password} onClick={()=>void act('login')}>Entrar</button><button className="secondary-action" disabled={busy||!email||password.length<8} onClick={()=>void act('signup')}>Criar conta</button></>}<p role="status">{notice}</p><p>Modo local preservado. Sessão temporária em memória; sincronização ainda não habilitada.</p></section></div>}</>;
}
