import {useEffect,useRef,useState} from 'react';
import {linkableAccounts} from './profile-accounts.mjs';

type Props={
 profileName:string;
 existing:{name:string}[];
 otherProfiles:{name:string;accounts:{name:string}[]}[];
 listAuthorized:()=>Promise<string[]>;
 onCancel:()=>void;
 onLink:(authorized:string[],selected:string[])=>void;
};

export default function AccountPicker({profileName,existing,otherProfiles,listAuthorized,onCancel,onLink}:Props){
 const title=useRef<HTMLLegendElement>(null);
 const [attempt,setAttempt]=useState(0);
 const [result,setResult]=useState<{emails:string[];failed:boolean}|null>(null);
 const [selected,setSelected]=useState<string[]>([]);
 useEffect(()=>{title.current?.focus();},[]);
 useEffect(()=>{
  let live=true;
  void listAuthorized().then(emails=>{if(live)setResult({emails,failed:false});}).catch(()=>{if(live)setResult({emails:[],failed:true});});
  return ()=>{live=false;};
 },[listAuthorized,attempt]);
 const choices=linkableAccounts(existing,result?.emails||[]);
 const picked=choices.filter(email=>selected.includes(email));
 const all=choices.length>0&&picked.length===choices.length;
 return <fieldset className="account-picker">
  <legend ref={title} tabIndex={-1}>Vincular ao perfil {profileName}</legend>
  {!result?<p role="status">Consultando contas já autorizadas…</p>:result.failed?<p role="status">Não foi possível consultar as contas do Google neste computador.</p>:choices.length?<p>Marque só os endereços que quer usar neste perfil. Não é necessário fazer login de novo.</p>:<p role="status">{result.emails.length?'Todas as contas autorizadas já estão neste perfil.':'Nenhuma conta autorizada. Para conectar uma nova, use Arquivo → Conectar conta Google.'}</p>}
  {!!choices.length&&<>
   <button type="button" className="secondary-action account-picker-all" onClick={()=>setSelected(all?[]:choices)}>{all?'Desmarcar todas':'Marcar todas'}</button>
   <div className="account-picker-list">{choices.map(email=>{
    const also=otherProfiles.filter(p=>p.accounts.some(a=>a.name.trim().toLowerCase()===email)).map(p=>p.name);
    return <label className="account-picker-choice" key={email}>
     <input type="checkbox" checked={selected.includes(email)} onChange={e=>{const checked=e.target.checked;setSelected(values=>checked?[...values,email]:values.filter(x=>x!==email));}}/>
     <span>{email}{also.length>0&&<small>Também em {also.join(', ')}</small>}</span>
    </label>;
   })}</div>
  </>}
  <div className="account-picker-actions">
   <button type="button" className="secondary-action" onClick={onCancel}>Cancelar</button>
   {result?.failed&&<button type="button" className="secondary-action" onClick={()=>{setResult(null);setAttempt(a=>a+1);}}>Tentar novamente</button>}
   {!!choices.length&&<button type="button" className="primary-action" disabled={!picked.length} onClick={()=>onLink(result!.emails,picked)}>Vincular selecionadas ({picked.length})</button>}
  </div>
 </fieldset>;
}
