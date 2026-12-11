import {googleAccessToken} from './google-oauth.js';
import {responseJson} from './gmail-json.js';
import {clearAccountCache} from './gmail-cache.js';
import {runDraftOperation} from './draft-message.js';
const base='https://gmail.googleapis.com/gmail/v1/users/me/';

export async function draftOperation(action,data){
 const {account}=data;
 if(typeof account!=='string'||account.length>254||!account.includes('@'))throw Error('Conta inválida.');
 const token=await googleAccessToken(account);
 async function req(path,method='GET',body){const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Gmail rascunhos — HTTP '+r.status);if(method==='DELETE')return {};return responseJson(r,'Gmail rascunhos',{...(method==='GET'&&path.startsWith('drafts?')?{empty204:{drafts:[]}}:{})});}
 const result=await runDraftOperation(action,data,req);
 if(['save','send','delete'].includes(action))await clearAccountCache(account).catch(()=>{});
 return result;
}
