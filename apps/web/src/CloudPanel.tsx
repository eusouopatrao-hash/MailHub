import { useState } from 'react';
import type { Profile } from './App';
const url='https://hxiyffihoirngyurwxtx.supabase.co';
const key='sb_publishable_CuGXOFlAgZvziFVewT1LdA_ONC7L0Qv';
type Session={access_token:string;refresh_token:string;expires_at:number;user:{id:string;email?:string}};
async function request(path:string, body:unknown, token?:string){
 const response=await fetch(url+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
 if(!response.ok){
  const detail=await response.json().catch(()=>null);
  const code=detail?.error_code||detail?.code||detail?.error;
  const message=detail?.msg||detail?.message||detail?.error_description;
  throw new Error('HTTP '+response.status+(typeof code==='string'?' ['+code+']':'')+(typeof message==='string'?': '+message:'. Confira os dados e tente novamente.'));
 }
 return response.status===204?null:response.json();
}
export default function CloudPanel({profiles,onRestore}:{profiles:Profile[];onRestore:(profiles:Profile[])=>void}){
 const [open,setOpen]=useState(false);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [session,setSession]=useState<Session|null>(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 async function freshSession(s:Session):Promise<Session>{
  if(Date.now()<s.expires_at-60000)return s;
  try{const d=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh_token});if(!d?.access_token||!d?.refresh_token||d.user?.id!==s.user.id)throw new Error('Sessão inválida');const next={access_token:d.access_token,refresh_token:d.refresh_token,expires_at:Date.now()+Number(d.expires_in||3600)*1000,user:d.user};setSession(next);return next;}catch{setSession(null);throw new Error('Sessão expirada. Entre novamente.');}
 }
 async function act(mode:'login'|'signup'|'logout'){
  setBusy(true);setNotice('');
  try{
   if(mode==='logout'){try{if(session){const s=await freshSession(session);await request('/auth/v1/logout',{},s.access_token);}}finally{setSession(null);}setNotice('Sessão encerrada.');}
   else {
    const data=await request(mode==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup',{email:email.trim(),password});
    if(data?.access_token&&data?.user?.id){setSession({access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Number(data.expires_in||3600)*1000,user:data.user});setNotice('Autenticação concluída.');}
    else setNotice('Confira seu e-mail para confirmar o cadastro antes de entrar.');
   }
  }catch(e){setNotice(e instanceof Error?e.message:'Falha de conexão.');}
  finally{setPassword('');setBusy(false);}
 }

 async function sync(mode:'upload'|'restore'){
  if(!session||busy)return;
  if(!window.confirm(mode==='upload'?'Enviar configurações locais à conta '+session.user.email+'? Perfis com o mesmo nome serão atualizados.':'Substituir os perfis locais pelos perfis da conta '+session.user.email+'? Uma cópia local será preservada.'))return;
  setBusy(true);setNotice('');
  const uid=session.user.id;
  let token=session.access_token;
  async function rest(table:string,query:string,body?:unknown){
   const res=await fetch(url+'/rest/v1/'+table+'?'+query,{method:body===undefined?'GET':'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)})});
   if(!res.ok)throw new Error(table+': HTTP '+res.status);
   return res.json();
  }
  try{
   token=(await freshSession(session)).access_token;
   if(mode==='upload'){
    const local=profiles.filter(p=>p.id!=='demo');
    if(!local.length)throw new Error('Crie um perfil pessoal antes de enviar.');
    if(new Set(local.map(p=>p.prefs.profileName.trim())).size!==local.length||local.some(p=>!p.prefs.profileName.trim()))throw new Error('Use nomes únicos e não vazios.');
    for(const p of local){
     const rows=await rest('mh_profiles','on_conflict=user_id,name',{user_id:uid,name:p.prefs.profileName.trim()});
     const id=rows[0].id;
     await rest('mh_preferences','on_conflict=profile_id',{profile_id:id,user_id:uid,theme:p.prefs.theme,accent_color:p.prefs.accent,density:p.prefs.density,reader_position:p.prefs.reader,notifications:p.notifications,settings:{mailhub_accounts:p.accounts,mailhub_signature:p.signature}});
    }
    setNotice('Perfis enviados. Perfis remotos não incluídos foram preservados.');
   }else{
    const rows=await rest('mh_profiles','select=id,name,mh_preferences(*)&user_id=eq.'+encodeURIComponent(uid));
    const next:Profile[]=rows.map((r:any)=>{const p=Array.isArray(r.mh_preferences)?r.mh_preferences[0]:r.mh_preferences;return {id:r.id,prefs:{profileName:r.name,theme:p?.theme==='light'?'light':'dark',accent:p?.accent_color||'#f97316',density:p?.density==='compact'?'compact':'comfortable',reader:p?.reader_position==='bottom'?'bottom':'right'},accounts:Array.isArray(p?.settings?.mailhub_accounts)?p.settings.mailhub_accounts.filter((a:any)=>typeof a?.name==='string'&&typeof a?.tag==='string'&&typeof a?.color==='string'):[],signature:typeof p?.settings?.mailhub_signature==='string'?p.settings.mailhub_signature:'',notifications:p?.notifications===true};});
    if(!next.length)throw new Error('Nenhum perfil na nuvem.');
    localStorage.setItem('mailhub:backup:'+Date.now(),JSON.stringify(profiles));
    onRestore(next);setNotice('Perfis restaurados. Cópia anterior preservada neste dispositivo.');
   }
  }catch(e){setNotice('Sincronização não concluída; operações anteriores podem ter sido gravadas. '+(e instanceof Error?e.message:''));}
  finally{setBusy(false);}
 }
 return <><button className="icon-button" title="Conta MailHub" onClick={()=>setOpen(true)}>{session?'Conectado':'Entrar'}</button>{open&&<div className="modal-backdrop"><section className="settings-card"><div className="modal-head"><h2>Conta MailHub</h2><button className="icon-button" onClick={()=>setOpen(false)}>Fechar</button></div>{session?<><p>{session.user.email}</p><button disabled={busy} className="primary-action" onClick={()=>void sync('upload')}>Enviar perfis para a nuvem</button><button disabled={busy} className="secondary-action" onClick={()=>void sync('restore')}>Restaurar perfis da nuvem</button><button disabled={busy} className="primary-action" onClick={()=>void act('logout')}>Sair</button></>:<><label>E-mail<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Senha<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary-action" disabled={busy||!email||!password} onClick={()=>void act('login')}>Entrar</button><button className="secondary-action" disabled={busy||!email||password.length<8} onClick={()=>void act('signup')}>Criar conta</button></>}<p role="status">{notice}</p><p>Modo local preservado. Sessão em memória com renovação sob demanda; sincronização manual de configurações. Nenhuma caixa de e-mail conectada.</p></section></div>}</>;
}
