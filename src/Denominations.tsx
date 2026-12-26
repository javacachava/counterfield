import {useState} from 'react';
import {money,tr} from './labels';
import type {Currency,Locale} from './domain';
export default function Denominations({currency,locale,onUse}:{currency:Currency;locale:Locale;onUse:(cents:number)=>void}){
 const [open,setOpen]=useState(false),[counts,setCounts]=useState<Record<number,string>>({});const t=(es:string,en:string)=>tr(locale,es,en),values=currency==='EUR'?[50000,20000,10000,5000,2000,1000,500,200,100,50,20,10,5,2,1]:[10000,5000,2000,1000,500,100,25,10,5,1];
 const valid=values.every(value=>!counts[value]||/^\d{1,5}$/.test(counts[value])),total=values.reduce((sum,value)=>sum+value*Number(counts[value]||0),0);
 return <details className="denominations" onToggle={e=>setOpen(e.currentTarget.open)}><summary>{t('Contar por denominaciones','Count by denomination')}</summary>{open&&<><div className="denomination-grid">{values.map(value=><label key={value}>{money(locale,currency,value)}<input type="number" min="0" max="99999" value={counts[value]||''} onChange={e=>setCounts({...counts,[value]:e.target.value})} aria-label={`${t('Cantidad de','Count of')} ${money(locale,currency,value)}`}/></label>)}</div><div className="denomination-total"><span>{t('Total contado','Counted total')}: <strong>{valid?money(locale,currency,total):'—'}</strong></span><button type="button" className="button secondary" disabled={!valid||total>10_000_000_000} onClick={()=>onUse(total)}>{t('Usar este importe','Use this amount')}</button></div></>}</details>
}
