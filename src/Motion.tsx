import {useEffect, useRef, useState} from 'react';
import {money} from './labels';
import type {Currency, Locale} from './domain';

/** Display-only interpolation. The accessible amount and all calculations stay exact. */
export function AnimatedMoney({value, locale, currency}: {value:number; locale:Locale; currency:Currency}) {
 const [display, setDisplay] = useState(value);
 const current = useRef(value);
 useEffect(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) {
   current.current = value; setDisplay(value); return;
  }
  const from = current.current;
  if (from === value) return;
  let frame = 0; const start = performance.now();
  const tick = (time:number) => {
   const progress = Math.min((time - start) / 220, 1);
   current.current = Math.round(from + (value - from) * (1 - (1 - progress) ** 3));
   setDisplay(current.current);
   if (progress < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  const onPreference = (event:MediaQueryListEvent) => {
   if (event.matches) {cancelAnimationFrame(frame);current.current=value;setDisplay(value)}
  };
  preference.addEventListener('change',onPreference);
  return () => {cancelAnimationFrame(frame);preference.removeEventListener('change',onPreference)};
 }, [value]);
 return <><span className="sr-only">{money(locale,currency,value)}</span><span aria-hidden="true">{money(locale,currency,display)}</span></>;
}

/** Animate an inert visual copy after state has changed; it never delays the transaction. */
export function animateRemoval(row:Element | null) {
 if (!(row instanceof HTMLElement) || matchMedia('(prefers-reduced-motion: reduce)').matches || !row.animate) return;
 const rect = row.getBoundingClientRect();
 const copy = row.cloneNode(true) as HTMLElement;
 copy.setAttribute('aria-hidden', 'true'); copy.setAttribute('inert', '');
 Object.assign(copy.style, {position:'fixed', left:`${rect.left}px`, top:`${rect.top}px`, width:`${rect.width}px`, height:`${rect.height}px`, margin:'0', zIndex:'10', pointerEvents:'none', background:'#fffdf8', transformOrigin:'top'});
 document.body.append(copy);
 const animation = copy.animate([{opacity:1,transform:'scaleY(1)'},{opacity:0,transform:'scaleY(.65) translateY(-5px)'}],{duration:180,easing:'ease-in'});
 void animation.finished.catch(()=>{}).finally(()=>copy.remove());
}
