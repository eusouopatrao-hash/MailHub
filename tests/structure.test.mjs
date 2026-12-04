import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root=new URL('../',import.meta.url);
test('workspaces web, desktop e api configurados',()=>{
 for(const name of ['web','desktop','api']){
  const file=new URL(`apps/${name}/package.json`,root);
  const pkg=JSON.parse(readFileSync(file,'utf8'));
  assert.equal(pkg.name,`@mailhub/${name}`);
 }
});
test('Electron restringe integração Node no renderer',()=>{
 const code=readFileSync(new URL('apps/desktop/main.js',root),'utf8');
 assert.match(code,/nodeIntegration:false/);
 assert.match(code,/contextIsolation:true/);
 assert.match(code,/sandbox:true/);
});
