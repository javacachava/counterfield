import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import PublicDisplay from './PublicDisplay';
import './review.css';
import './counterfield-art.css';
import './app.css';
import './motion.css';
import './business.css';

document.documentElement.classList.add('js');
function publicMode():'display'|'kds'|'kiosk'|null{const mode=new URLSearchParams(location.hash.slice(1)).get('view');return mode==='display'||mode==='kds'||mode==='kiosk'?mode:null}
function Root(){const [mode,setMode]=useState(publicMode);useEffect(()=>{const update=()=>setMode(publicMode());window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[]);return mode?<PublicDisplay mode={mode}/>:<App/>}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Root/></React.StrictMode>);
if(import.meta.env.PROD && 'serviceWorker' in navigator){
 window.addEventListener('load',()=>{void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`,{scope:import.meta.env.BASE_URL}).then(registration=>{
  const announce=()=>{if(registration.waiting&&navigator.serviceWorker.controller)window.dispatchEvent(new CustomEvent('counterfield-update',{detail:registration}))};
  announce();registration.addEventListener('updatefound',()=>{registration.installing?.addEventListener('statechange',announce)});
 }).catch(()=>{})});
}
