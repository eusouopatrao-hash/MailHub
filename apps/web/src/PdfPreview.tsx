import {useEffect,useRef,useState} from 'react';
import {AnnotationMode,getDocument,PDFWorker,type PDFDocumentProxy,type RenderTask} from 'pdfjs-dist';
import BundledWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker&inline';

const MAX_CANVAS_EDGE=2048;
const MAX_PAGES=300;
const TIMEOUT_MS=15000;

type Session={pdf:PDFDocumentProxy;stop:()=>void};

export default function PdfPreview({data,name}:{data:string;name:string}){
 const [session,setSession]=useState<Session|null>(null);
 const [page,setPage]=useState(1);
 const [rendered,setRendered]=useState(0);
 const [error,setError]=useState('');
 const stage=useRef<HTMLDivElement>(null);

 useEffect(()=>{
  let alive=true;
  let stop=()=>{};
  const fail=(message:string)=>{
   if(!alive)return;
   setError(message);
   stop();
  };
  const timer=window.setTimeout(()=>fail('O PDF demorou demais para abrir. Use Salvar para baixá-lo.'),TIMEOUT_MS);
  void (async()=>{
   try{
    const decoded=atob(data);
    const bytes=new Uint8Array(decoded.length);
    for(let i=0;i<decoded.length;i++)bytes[i]=decoded.charCodeAt(i);
    const port=new BundledWorker({name:'mailhub-pdf'});
    let disposed=false;
    let worker:PDFWorker|undefined;
    let destroy:(()=>Promise<void>)|undefined;
    stop=()=>{
     if(disposed)return;
     disposed=true;
     // Attempt orderly disposal, but cannot wait on a stalled worker indefinitely.
     let finished=false;
     let deadline:number|undefined;
     const terminate=()=>{
      if(finished)return;
      finished=true;
      window.clearTimeout(deadline);
      worker?.destroy();
      port.terminate();
     };
     if(!destroy){terminate();return;}
     deadline=window.setTimeout(terminate,750);
     void destroy().then(terminate,terminate);
    };
    port.addEventListener('error',()=>fail('Não foi possível iniciar a prévia. Use Salvar para baixar o PDF.'),{once:true});
    worker=PDFWorker.create({port});
    const task=getDocument({
     data:bytes,worker,enableXfa:false,useWasm:false,useWorkerFetch:false,
     useSystemFonts:true,disableFontFace:true,maxImageSize:16_000_000,canvasMaxAreaInBytes:32_000_000,
     stopAtErrors:true,
    });
    destroy=()=>task.destroy();
    const pdf=await task.promise;
    if(!alive||disposed)return;
    if(pdf.numPages<1||pdf.numPages>MAX_PAGES){fail('A prévia aceita PDFs de até 300 páginas. Use Salvar para baixar o arquivo.');return;}
    setSession({pdf,stop});
   }catch(e){
    const locked=e instanceof Error&&e.name==='PasswordException';
    fail(locked?'PDF protegido por senha. Use Salvar para abri-lo fora do MailHub.':'Não foi possível abrir este PDF. Use Salvar para baixá-lo.');
   }finally{window.clearTimeout(timer);}
  })();
  return ()=>{alive=false;window.clearTimeout(timer);stop();};
 },[data]);

 useEffect(()=>{
  if(!session||error||!stage.current)return;
  const host=stage.current;
  const canvas=document.createElement('canvas');
  let alive=true;
  let renderTask:RenderTask|undefined;
  const fail=(message:string)=>{
   if(!alive)return;
   setError(message);
   renderTask?.cancel();
   session.stop();
  };
  const timer=window.setTimeout(()=>fail('A página demorou demais para renderizar. Use Salvar para baixar o PDF.'),TIMEOUT_MS);
  void (async()=>{
   try{
    const pdfPage=await session.pdf.getPage(page);
    if(!alive)return;
    const base=pdfPage.getViewport({scale:1});
    if(!(base.width>0&&base.height>0&&Number.isFinite(base.width)&&Number.isFinite(base.height)))throw Error('Invalid viewport');
    const scale=Math.min(1.6,MAX_CANVAS_EDGE/Math.max(base.width,base.height));
    const viewport=pdfPage.getViewport({scale});
    canvas.width=Math.max(1,Math.ceil(viewport.width));
    canvas.height=Math.max(1,Math.ceil(viewport.height));
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',name+', página '+page);
    renderTask=pdfPage.render({canvas,viewport,annotationMode:AnnotationMode.DISABLE});
    await renderTask.promise;
    if(alive){host.replaceChildren(canvas);setRendered(page);pdfPage.cleanup();}
   }catch{fail('Não foi possível exibir esta página. Use Salvar para baixar o PDF.');}
   finally{window.clearTimeout(timer);}
  })();
  return ()=>{
   alive=false;
   window.clearTimeout(timer);
   renderTask?.cancel();
   host.replaceChildren();
   canvas.width=0;
   canvas.height=0;
  };
 },[session,page,error,name]);

 return <div className="pdf-preview-content">
  {session&&!error&&<nav aria-label="Páginas do PDF">
   <button type="button" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}>Anterior</button>
   <span aria-live="polite">Página {page} de {session.pdf.numPages}</span>
   <button type="button" onClick={()=>setPage(p=>Math.min(session.pdf.numPages,p+1))} disabled={page===session.pdf.numPages}>Próxima</button>
  </nav>}
  {error?<p role="alert">{error}</p>:rendered!==page&&<p role="status">{session?'Renderizando página…':'Abrindo PDF…'}</p>}
  <div className="pdf-preview-stage" ref={stage} hidden={Boolean(error)} />
 </div>;
}
