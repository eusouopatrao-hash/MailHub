import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isHiddenMailElement} from '../apps/web/src/email-layout.mjs';

test('mantém trechos invisíveis fora do corpo exibido ao limpar o HTML',()=>{
 const hidden=options=>isHiddenMailElement(options);
 const css=styles=>({getStyle:property=>styles[property]||''});
 for(const value of [
  {hidden:true},{name:'mail-preview PREHEADER'},{name:'email-preview-text'},{rawStyle:'font-size:1px; mso-hide:all !important; width:1px'},
  css({display:'none'}),css({visibility:'hidden'}),css({opacity:'0'}),
  css({'max-height':'0px',overflow:'hidden'}),css({width:'0', 'overflow-x':'clip'}),
 ])assert.equal(hidden(value),true,JSON.stringify(value));
 for(const value of [
  {},{name:'not-a-preheader-widget'},{rawStyle:'border:1px solid red'},
  css({display:'table',width:'100%'}),css({overflow:'hidden','max-height':'280px'}),css({height:'0px'}),
 ])assert.equal(hidden(value),false,JSON.stringify(value));
});
