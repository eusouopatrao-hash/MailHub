import {useMemo,useState} from 'react';
import {isHiddenMailElement} from './email-layout.mjs';
const tags=new Set('p div span br hr b strong i em u s strike small big sub sup h1 h2 h3 h4 h5 h6 blockquote pre code ul ol li dl dt dd table thead tbody tfoot tr td th caption colgroup col center font a img'.split(' '));
const drop=new Set('script style iframe frame object embed svg math template form input button select textarea link meta base video audio source'.split(' '));
const styleNames=new Set('color background-color font-family font-size font-weight font-style text-align text-decoration line-height vertical-align border border-color border-width border-style border-collapse padding padding-top padding-bottom padding-left padding-right margin margin-top margin-bottom margin-left margin-right width max-width height white-space'.split(' '));
export function safeDocument(html:string,images:{cid:string;url:string}[]=[]){
 const source=new DOMParser().parseFromString(html.slice(0,2000000),'text/html');
 const out=document.implementation.createHTMLDocument('');
 function copy(node:Node,parent:Node,depth=0){
  if(depth>60)return;
  if(node.nodeType===3){parent.appendChild(out.createTextNode(node.textContent||''));return;}
  if(node.nodeType!==1)return;
  const el=node as Element,tag=el.localName.toLowerCase();
  if(drop.has(tag))return;
  const style=(el as HTMLElement).style;
  if(isHiddenMailElement({hidden:el.hasAttribute('hidden'),name:(el.id||'')+' '+(el.getAttribute('class')||''),rawStyle:el.getAttribute('style')||'',getStyle:key=>style?.getPropertyValue(key)||''}))return;
  if(tag==='img'){const src=el.getAttribute('src')||'';let cid='';if(src.toLowerCase().startsWith('cid:')){try{cid=decodeURIComponent(src.slice(4));}catch{}}const image=images.find(i=>i.cid===cid&&/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(i.url));if(image){const img=out.createElement('img');img.src=image.url;img.alt=el.getAttribute('alt')||'';img.style.maxWidth='100%';img.style.height='auto';parent.appendChild(img);return;}const placeholder=out.createElement('span');placeholder.textContent='[Imagem bloqueada'+(el.getAttribute('alt')?': '+el.getAttribute('alt')!.slice(0,200):'')+']';parent.appendChild(placeholder);return;}
  const target=tags.has(tag)?out.createElement(tag==='a'?'span':tag):null;
  const avoidNarrowWidth=(name:string,value:string)=>(name==='width'||name==='max-width')&&
   /^(?:0|1|2)(?:\.0+)?(?:px)?$/i.test(value.trim())&&!!el.textContent?.trim();
  if(target){for(const name of ['colspan','rowspan','width','height','align','valign','bgcolor','color','face','size']){const v=el.getAttribute(name);if(v&&!avoidNarrowWidth(name,v)&&/^[a-zA-Z0-9#%, ._-]{1,80}$/.test(v))target.setAttribute(name,v);}
   if(style)for(const name of styleNames){const v=style.getPropertyValue(name);if(v&&v.length<200&&!avoidNarrowWidth(name,v)&&/^[a-zA-Z0-9#%,.() "'+\/-]+$/.test(v)&&!/(url|expression|var|image|attr)\s*\(/i.test(v))target.style.setProperty(name,v);}
   parent.appendChild(target);
  }
  for(const child of Array.from(node.childNodes))copy(child,target||parent,depth+1);
 }
 for(const node of Array.from(source.body.childNodes))copy(node,out.body);
 return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"><style>body{font:14px Arial,sans-serif;color:#202124;background:#fff;overflow-wrap:anywhere;margin:16px}table{max-width:100%}pre{white-space:pre-wrap}</style></head><body>'+out.body.innerHTML+'</body></html>';
}
export default function MailHtml({html,body,images}:{html:string;body:string;images?:{cid:string;url:string}[]}){
 const [formatted,setFormatted]=useState(true);const doc=useMemo(()=>safeDocument(html,images),[html,images]);
 return <div className="mail-html"><div className="mail-html-controls"><button onClick={()=>setFormatted(v=>!v)}>{formatted?'Ver texto simples':'Ver HTML'}</button><small>Imagens externas e links bloqueados</small></div>{formatted?<iframe title="Conteúdo formatado do e-mail" sandbox="" referrerPolicy="no-referrer" srcDoc={doc}/>:<div className="body-text">{body}</div>}</div>;
}
