import {useEffect,useRef,useState} from 'react';
import {Check,ScanLine} from 'lucide-react';
import {productName,tr} from './labels';
import type {Locale,Product,ProductId} from './domain';

/** A manual interaction with existing sample products, never a camera or hardware scan. */
export default function DemoScanner({products,locale,close,onAdd}:{products:Product[];locale:Locale;close:()=>void;onAdd:(id:ProductId)=>boolean}) {
 const ref=useRef<HTMLDialogElement>(null),timer=useRef<number|undefined>(undefined);
 const [selected,setSelected]=useState<ProductId>(products[0].id),[phase,setPhase]=useState<'ready'|'scanning'|'found'>('ready'),[error,setError]=useState(false);
 const t=(es:string,en:string)=>tr(locale,es,en);
 useEffect(()=>{ref.current?.showModal();return()=>clearTimeout(timer.current)},[]);
 function scan(){
  setPhase('scanning');
  timer.current=window.setTimeout(()=>setPhase('found'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:650);
 }
 return <dialog className="modal scanner-modal" ref={ref} aria-labelledby="scanner-title" onClose={close}>
  <div className="modal-heading"><div><p className="eyebrow">{t('HERRAMIENTA DE DEMO','DEMO TOOL')}</p><h2 id="scanner-title">{t('Escáner de ejemplo','Sample scanner')}</h2></div><button type="button" className="icon-button" onClick={()=>ref.current?.close()} aria-label={t('Cerrar','Close')}>×</button></div>
  <p className="modal-copy">{t('Elige un producto para simular su lectura. No se usa cámara ni un lector real.','Choose a product to simulate a scan. No camera or real scanner is used.')}</p>
  <div className={`scanner-stage ${phase}`} aria-hidden="true"><ScanLine size={44} strokeWidth={1.3}/>{phase==='scanning'&&<span className="scanner-beam"/>}{phase==='found'&&<span className="scanner-found"><Check size={20}/></span>}</div>
  <label>{t('Producto de ejemplo','Sample product')}<select value={selected} disabled={phase==='scanning'} onChange={e=>{setSelected(e.target.value as ProductId);setPhase('ready');setError(false)}}>{products.map(p=><option key={p.id} value={p.id}>{productName(locale,p.id,products)}</option>)}</select></label>
  <p className="scanner-status" role="status">{phase==='found'?t('Producto de ejemplo identificado.','Sample product identified.'):phase==='scanning'?t('Simulando lectura…','Simulating scan…'):t('Listo para simular una lectura.','Ready to simulate a scan.')}</p>
  {error&&<p className="form-error" role="alert">{t('No se pudo añadir. Revisa las existencias y el estado de la demo.','Could not add the product. Check sample stock and the demo status.')}</p>}
  <div className="modal-actions"><button type="button" className="button secondary" onClick={()=>ref.current?.close()}>{t('Cancelar','Cancel')}</button>{phase==='found'?<button type="button" className="button primary" onClick={()=>{if(onAdd(selected))ref.current?.close();else setError(true)}}>{t('Añadir al pedido','Add to order')}</button>:<button type="button" className="button primary" disabled={phase==='scanning'} onClick={scan}>{t('Simular lectura','Simulate scan')}</button>}</div>
 </dialog>;
}
