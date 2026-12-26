import {defineConfig, type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {createHash} from 'node:crypto';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join,relative,sep} from 'node:path';

/** Generate an allowlisted, versioned shell cache after Vite emits its hashed assets. */
function offlineShell():Plugin {
 return {name:'counterfield-offline-shell',apply:'build',async closeBundle(){
  const root=join(process.cwd(),'dist'),paths:string[]=[];
  async function walk(dir:string){for(const entry of await readdir(dir,{withFileTypes:true})){const absolute=join(dir,entry.name);if(entry.isDirectory())await walk(absolute);else if(/\.(?:html|css|js|svg|png|webp|woff2|ttf|webmanifest)$/.test(entry.name)&&entry.name!=='sw.js')paths.push(relative(root,absolute).split(sep).join('/'))}}
  await walk(root);paths.sort();
  const digest=createHash('sha256');for(const path of paths){digest.update(path);digest.update(await readFile(join(root,path)))}
  const files=['./',...paths.map(path=>`./${path}`)],version=digest.digest('hex').slice(0,16);
  const script=`/* Generated public shell only. No transactions or API data are cached. */\nconst scope=new URL(self.registration.scope);\nconst prefix=\`counterfield-vite-shell:\${scope.pathname}:\`;\nconst cacheName=prefix+${JSON.stringify(version)};\nconst files=${JSON.stringify(files)};\nconst allowed=new Set(files.map(path=>new URL(path,scope).pathname));\nself.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files))));\nself.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key))))));\nself.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});\nself.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==scope.origin||url.search||!allowed.has(url.pathname))return;event.respondWith((async()=>{try{const response=await fetch(request);if(response.ok){try{const cache=await caches.open(cacheName);await cache.put(request,response.clone())}catch{}}return response}catch(error){try{const cache=await caches.open(cacheName),cached=await cache.match(request,{ignoreVary:true});if(cached)return cached}catch{}throw error}})())});\n`;
  await writeFile(join(root,'sw.js'),script);
 }};
}
export default defineConfig({base:process.env.DEMO_BASE||'/',plugins:[react(),offlineShell()]});
