import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../dist/sw.js',import.meta.url),'utf8');
const handlers={},deleted=[],added=[];let networkError=false,cacheWriteError=false,networkCalls=0,ignoreVary=false;
const cache={addAll:async paths=>added.push(...paths),put:async()=>{if(cacheWriteError)throw Error('quota')},match:async(_request,options)=>{ignoreVary=options?.ignoreVary===true;return new Response('cached shell')}};
const caches={open:async()=>cache,keys:async()=>['counterfield-vite-shell:/:old','another-project-cache'],delete:async name=>{deleted.push(name);return true}};
const self={registration:{scope:'https://counterfield.example/'},addEventListener:(type,fn)=>handlers[type]=fn,skipWaiting:()=>{}};
const context=vm.createContext({self,caches,URL,Response,fetch:async()=>{networkCalls++;if(networkError)throw Error('network');return new Response('network shell')}});vm.runInContext(source,context);
let wait;handlers.install({waitUntil:value=>wait=value});await wait;assert(added.includes('./')&&added.includes('./index.html'));assert(added.every(path=>!path.includes('ping.txt')&&!path.includes('/api/')&&!path.includes('?')));
handlers.activate({waitUntil:value=>wait=value});await wait;assert.deepEqual(deleted,['counterfield-vite-shell:/:old']);
async function dispatch(url,method='GET'){let response;handlers.fetch({request:{url,method},respondWith:value=>response=value});return response}
cacheWriteError=true;let response=await dispatch('https://counterfield.example/logo.svg');assert.equal(await response.text(),'network shell');
networkError=true;response=await dispatch('https://counterfield.example/logo.svg');assert.equal(await response.text(),'cached shell');assert.equal(ignoreVary,true,'public shell fallback must tolerate Vary: Origin');
const before=networkCalls;for(const [url,method] of [['https://counterfield.example/logo.svg?private=1','GET'],['https://counterfield.example/ping.txt?counterfield_check=1','GET'],['https://counterfield.example/api/sales','GET'],['https://counterfield.example/logo.svg','POST'],['https://other.example/logo.svg','GET']])assert.equal(await dispatch(url,method),undefined);
assert.equal(networkCalls,before);console.log('Service worker caches only the public shell and fails over without intercepting queries or writes');
