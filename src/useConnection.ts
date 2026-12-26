import {useCallback,useEffect,useRef,useState} from 'react';
export type Connection='checking'|'online'|'offline';

/** Checks only the local demo shell. It does not represent a transactional backend. */
export function useConnection(){
 const [status,setStatus]=useState<Connection>(navigator.onLine?'checking':'offline');
 const generation=useRef(0),controller=useRef<AbortController|null>(null),pending=useRef<Promise<boolean>|null>(null),mounted=useRef(true);
 const mark=useCallback((next:Connection)=>{if(mounted.current)setStatus(next)},[]);
 const verify=useCallback(()=>{
  if(!navigator.onLine){mark('offline');return Promise.resolve(false)}
  if(pending.current)return pending.current;
  const id=++generation.current,abort=new AbortController();controller.current=abort;mark('checking');
  const timer=window.setTimeout(()=>abort.abort(),3000);
  const request=(async()=>{
   let ok=false;
   try{const response=await fetch(`${import.meta.env.BASE_URL}ping.txt?counterfield_check=${id}`,{cache:'no-store',signal:abort.signal});ok=response.ok&&(await response.text()).trim()==='counterfield local shell'&&navigator.onLine}catch{ok=false}finally{clearTimeout(timer)}
   if(id!==generation.current||!mounted.current)return false;
   mark(ok?'online':'offline');return ok;
  })();
  pending.current=request;
  void request.finally(()=>{if(pending.current===request)pending.current=null;if(controller.current===abort)controller.current=null});
  return request;
 },[mark]);
 useEffect(()=>{
  mounted.current=true;
  const offline=()=>{generation.current++;controller.current?.abort();controller.current=null;pending.current=null;mark('offline')};
  const online=()=>{void verify()};
  const visibility=()=>{if(!document.hidden)void verify()};
  window.addEventListener('offline',offline);window.addEventListener('online',online);document.addEventListener('visibilitychange',visibility);
  const timer=window.setInterval(()=>{if(!document.hidden)void verify()},30000);void verify();
  return()=>{mounted.current=false;generation.current++;controller.current?.abort();controller.current=null;pending.current=null;clearInterval(timer);window.removeEventListener('offline',offline);window.removeEventListener('online',online);document.removeEventListener('visibilitychange',visibility)};
 },[mark,verify]);
 return {status,verify};
}
