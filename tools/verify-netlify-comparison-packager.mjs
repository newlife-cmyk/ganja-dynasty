import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const script=path.resolve('scripts/build-netlify-comparison.mjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'gd-netlify-compare-'));
let count=0;const check=(ok,msg)=>{assert.ok(ok,msg);count++};
function put(file,data){const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data)}
try{
 put('package.json',JSON.stringify({version:'0.12.3-preview.49'}));
 put('dist/index.html','<!doctype html><html><head><link rel="stylesheet" href="/assets/app.css"></head><body><script type="module" src="/assets/app.js"></script></body></html>');
 put('dist/assets/app.js','console.log("boot")');put('dist/assets/app.css','body{background:url("./tile.png")}');put('dist/assets/tile.png','asset');put('dist/assets/dev.js.map','{}');put('dist/debug.log','ignore');
 const run=()=>spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'});
 let result=run();check(result.status===0,'the PlayCanvas production package builds from the common Vite dist: '+result.stderr);
 for(const [dir,renderer,id] of [['dist-netlify-playcanvas','playcanvas-preview','PLAYCANVAS_NETLIFY_DROP']]){
  const html=fs.readFileSync(path.join(root,dir,'index.html'),'utf8');
  const meta=JSON.parse(fs.readFileSync(path.join(root,dir,'BUILD_INFO.json'),'utf8'));
  check(html.includes("u.searchParams.set('renderer',\""+renderer+"\")"),'renderer default '+renderer);
  check(meta.renderer===renderer&&meta.package===id,'correct identity metadata '+renderer);
  check(fs.existsSync(path.join(root,dir,'index.html')),'root index exists '+renderer);
  check(fs.existsSync(path.join(root,dir,'assets/tile.png')),'relative CSS asset copied '+renderer);
  check(!fs.existsSync(path.join(root,dir,'assets/dev.js.map'))&&!fs.existsSync(path.join(root,dir,'debug.log')),'debug artefacts excluded '+renderer);
  check(fs.readFileSync(path.join(root,dir,'_redirects'),'utf8').includes('/index.html'),'SPA fallback '+renderer);
  check(fs.existsSync(path.join(root,dir,'netlify.toml')),'Netlify config '+renderer);
 }
 put('dist/assets/app.css','body{background:url("./missing.png")}');result=run();
 check(result.status!==0,'missing CSS asset rejected');check((result.stderr+result.stdout).includes('Missing local asset'),'missing asset cause reported');
 check(!fs.existsSync(path.join(root,'dist-netlify-threejs')),'legacy Three.js package is not published');
 console.log('PlayCanvas Netlify packager: '+count+' assertions passed.');
}finally{fs.rmSync(root,{recursive:true,force:true})}
