const previewName=/^(?:email[-_])?(?:pre[-_]?header(?:[-_]text)?|preview[-_]text)$/i;
const legacyHidden=/(?:^|;)\s*mso-hide\s*:\s*all\s*(?:!important\s*)?(?:;|$)/i;
const zeroSize=/^0+(?:\.0+)?(?:px|em|rem|pt|%)?$/i;

// The sanitizer drops arbitrary styles. It must not make hidden content visible
// just because the incoming message used a style that isn't on the allowlist.
export function isHiddenMailElement({hidden=false,name='',rawStyle='',getStyle=()=>''}){
 if(hidden||name.split(/\s+/).some(part=>previewName.test(part))||legacyHidden.test(rawStyle))return true;
 const value=key=>getStyle(key).trim().toLowerCase();
 if(value('display')==='none'||['hidden','collapse'].includes(value('visibility'))||value('opacity')==='0')return true;
 const overflow=key=>['hidden','clip'].includes(value(key))||['hidden','clip'].includes(value('overflow'));
 return (['height','max-height'].some(k=>zeroSize.test(value(k)))&&overflow('overflow-y'))||
  (['width','max-width'].some(k=>zeroSize.test(value(k)))&&overflow('overflow-x'));
}
