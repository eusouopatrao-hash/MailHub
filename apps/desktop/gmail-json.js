export async function responseJson(response,context,{retry}={}){
 const parse=async r=>{if(!r.ok)throw Error(context+' — HTTP '+r.status);const raw=await r.text();if(!raw.trim())throw Error(context+' — resposta vazia (HTTP '+r.status+').');let value;try{value=JSON.parse(raw);}catch{throw Error(context+' — JSON inválido (HTTP '+r.status+').');}if(!value||typeof value!=='object'||Array.isArray(value))throw Error(context+' — formato inesperado.');return value;};
 try{return await parse(response);}catch(e){if(!retry||!response.ok)throw e;return parse(await retry());}
}
