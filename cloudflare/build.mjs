import {cp,mkdir,readFile,writeFile,access,readdir} from 'node:fs/promises';
import {execSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'..'),dist=path.join(here,'dist');
const profile=JSON.parse(await readFile(path.join(here,'profile.json'),'utf8'));
const run=(cmd,cwd=root)=>execSync(cmd,{cwd,stdio:'inherit',env:{...process.env,VITE_BASE_PATH:'/',BASE_PATH:'/',VITE_STATIC_DATA:'false'}});
await mkdir(dist,{recursive:true});
if(profile.npmBuild){
 if(!profile.noInstall){try{await access(path.join(root,'node_modules'));}catch{run('npm ci --no-audit --no-fund');}}
 const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
 if(pkg.scripts?.test)run('npm test');
 run('npm run build');
 await cp(path.join(root,'dist'),dist,{recursive:true});
}else{
 if(profile.check)run(profile.check);
 if(profile.files){for(const file of profile.files)await cp(path.join(root,file),path.join(dist,file),{recursive:true});}
 else await cp(path.join(root,profile.source),dist,{recursive:true});
}
if(profile.markdown){
 const {marked}=await import('marked');
 for(const name of await readdir(dist))if(name.endsWith('.md')){
  const raw=await readFile(path.join(dist,name),'utf8');const title=/^title:\s*(.+)$/m.exec(raw)?.[1]||profile.title;
  const body=marked.parse(raw.replace(/^---\s*\n[\s\S]*?\n---\s*\n/,''));
  const html='<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><style>body{max-width:900px;margin:48px auto;padding:0 24px;font:17px/1.7 system-ui,sans-serif;color:#253342}h1,h2{line-height:1.3}a{color:#086a9d}pre,code{background:#f1f4f6;overflow-wrap:anywhere}pre{padding:16px;overflow:auto}@media(prefers-color-scheme:dark){body{background:#172029;color:#e1e9ee}a{color:#7ecfff}pre,code{background:#253442}}</style><main>'+body+'</main></html>';
  await writeFile(path.join(dist,name.replace(/\.md$/,'.html')),html);
  if(name==='privacy.md')await writeFile(path.join(dist,'index.html'),html);
 }
}
for(const name of await readdir(dist))if(name.endsWith('.webmanifest')){
 const file=path.join(dist,name);const manifest=JSON.parse(await readFile(file,'utf8'));manifest.id='/';manifest.start_url='./';manifest.scope='./';await writeFile(file,JSON.stringify(manifest,null,2));
}
await writeFile(path.join(dist,'_headers'),'/sw.js\n  Cache-Control: no-cache\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
console.log('Cloudflare build ready: '+profile.domain);
