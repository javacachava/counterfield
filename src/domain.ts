import {z} from 'zod';
import {retailSchema,emptyRetail} from './retail-schema.ts';

export const productIds=['espresso','flatwhite','icedlatte','croissant','cinnamon','sandwich'] as const;
export const categories=['coffee','bakery','food'] as const;
export const currencies=['USD','EUR'] as const;
export type ProductId=string;
export type Category=string;
export type Currency=(typeof currencies)[number];
export type Role='admin'|'manager'|'cashier'|'barista';
export type Locale='es'|'en';
export type ErrorCode='not-found'|'stock'|'cart-stock'|'empty'|'closed'|'cash'|'amount'|'already-void'|'closed-sale'|'limit'|'currency'|'duplicate'|'returned';
export type Result<T>={ok:true;value:T}|{ok:false;error:ErrorCode};
const fail=(error:ErrorCode):Result<never>=>({ok:false,error});
const int=(max:number)=>z.number().int().min(0).max(max);
const productSchema=z.object({id:z.string().min(1).max(80),cents:int(10_000_000),stock:int(100_000),name:z.string().trim().min(1).max(100).optional(),category:z.string().min(1).max(80).optional(),sku:z.string().max(40).optional(),barcode:z.string().max(40).optional(),cost:int(10_000_000).optional(),minimum:int(100_000).optional(),kind:z.enum(['product','extra']).optional(),archived:z.boolean().optional(),variant:z.string().max(60).optional()});
const lineSchema=z.object({id:z.string().min(1).max(80),name:z.string().max(100).optional(),variant:z.string().max(60).optional(),category:z.string().max(80).optional(),qty:z.number().int().min(1).max(100_000),cents:int(10_000_000),cost:int(10_000_000).optional(),discount:z.union([z.literal(0),z.literal(5),z.literal(10)]).default(0)});
const dateSchema=z.string().min(1).max(40).refine(v=>Number.isFinite(Date.parse(v)));
export function amountBreakdown(lines:{qty:number;cents:number;discount:number}[],discount:number,taxRate:number){const subtotal=lines.reduce((n,l)=>n+l.qty*l.cents,0),lineDiscount=lines.reduce((n,l)=>n+Math.round(l.qty*l.cents*l.discount/100),0),base=subtotal-lineDiscount,orderDiscount=Math.round(base*discount/100),tax=Math.round((base-orderDiscount)*taxRate/100);return {subtotal,lineDiscount,orderDiscount,tax,total:base-orderDiscount+tax}}
function saleTotalFromLines(lines:{qty:number;cents:number;discount:number}[],discount:number,taxRate:number){return amountBreakdown(lines,discount,taxRate).total}
const saleSchema=z.object({id:z.string().min(1).max(80),sessionId:z.string().min(1).max(80),at:dateSchema,currency:z.enum(currencies),lines:z.array(lineSchema).min(1).max(500),subtotal:int(6_000_000_000_000),discount:z.union([z.literal(0),z.literal(5),z.literal(10)]),total:int(6_000_000_000_000),cash:int(10_000_000_000),card:int(10_000_000_000).default(0),storeName:z.string().max(160).optional(),receiptNote:z.string().max(160).optional(),taxRate:z.number().int().min(0).max(30).default(0),customerId:z.string().nullable().default(null),staffId:z.string().nullable().default(null),points:int(100_000_000).default(0),redeemed:int(100_000_000).default(0),usage:z.array(z.object({productId:z.string(),ingredientId:z.string(),amount:int(10_000_000_000)})).default([]),voidedAt:dateSchema.nullable(),voidReason:z.string().max(160)}).refine(s=>new Set(s.lines.map(l=>l.id)).size===s.lines.length && s.subtotal===s.lines.reduce((sum,l)=>sum+l.qty*l.cents,0) && s.total===saleTotalFromLines(s.lines,s.discount,s.taxRate) && s.card<=s.total && s.cash>=s.total-s.card && (s.voidedAt!==null ? !!s.voidReason.trim() : !s.voidReason),'Invalid sale');
type RefundableSale={lines:{id:string;qty:number;cents:number;discount:number}[];total:number;card:number};
function allocatedRefund(sale:RefundableSale,productId:string,before:number,qty:number,previousAmount:number){
 const line=sale.lines.find(l=>l.id===productId);if(!line)return null;
 const weights=sale.lines.map(l=>l.qty*l.cents-Math.round(l.qty*l.cents*l.discount/100)),totalWeight=weights.reduce((a,b)=>a+b,0),index=sale.lines.findIndex(l=>l.id===productId),prefix=weights.slice(0,index).reduce((a,b)=>a+b,0),weight=weights[index],mulDiv=(a:number,b:number,c:number)=>Number(BigInt(a)*BigInt(b)/BigInt(c)),position=(n:number)=>prefix+mulDiv(weight,n,line.qty);
 const amount=totalWeight?mulDiv(sale.total,position(before+qty),totalWeight)-mulDiv(sale.total,position(before),totalWeight):0,cashApplied=sale.total-sale.card,cash=sale.total?mulDiv(cashApplied,previousAmount+amount,sale.total)-mulDiv(cashApplied,previousAmount,sale.total):0;
 return {amount,cash};
}
const sessionSchema=z.object({id:z.string().min(1).max(80),opening:int(10_000_000_000),openedAt:dateSchema});
const closureSchema=z.object({id:z.string().min(1).max(80),openedAt:dateSchema,closedAt:dateSchema,opening:int(10_000_000_000),expected:int(50_010_000_000_000),counted:int(10_000_000_000),salesTotal:z.number().int().min(-50_000_000_000_000).max(50_000_000_000_000),cashSales:z.number().int().min(-50_000_000_000_000).max(50_000_000_000_000).optional(),cashAdjustments:z.number().int().min(-50_000_000_000_000).max(50_000_000_000_000).optional(),salesCount:int(5000),currency:z.enum(currencies)}).refine(c=>c.expected===c.opening+(c.cashSales??c.salesTotal)+(c.cashAdjustments??0),'Invalid closure');
export const stateSchema=z.object({
  version:z.literal(1),revision:int(Number.MAX_SAFE_INTEGER),currency:z.enum(currencies),role:z.enum(['admin','manager','cashier','barista']),
  products:z.array(productSchema).min(1).max(500),cart:z.record(z.string().min(1).max(80),z.number().int().min(1).max(100_000)),retail:retailSchema.default(emptyRetail),
  discount:z.union([z.literal(0),z.literal(5),z.literal(10)]),session:sessionSchema.nullable(),sales:z.array(saleSchema).max(5000),closures:z.array(closureSchema).max(1000),
}).refine(s=>new Set(s.products.map(p=>p.id)).size===s.products.length && Object.entries(s.cart).every(([id,qty])=>(s.products.find(p=>p.id===id)?.stock??0)>=qty) && new Set(s.sales.map(x=>x.id)).size===s.sales.length && new Set(s.closures.map(x=>x.id)).size===s.closures.length && s.sales.every(x=>x.currency===s.currency) && s.closures.every(x=>x.currency===s.currency),'Invalid demo state').refine(s=>{
  const unique=(items:{id:string}[])=>new Set(items.map(x=>x.id)).size===items.length,hasProduct=(id:string)=>s.products.some(p=>p.id===id),hasCustomer=(id:string|null)=>!id||s.retail.customers.some(c=>c.id===id),hasStaff=(id:string|null)=>!id||s.retail.staff.some(x=>x.id===id);
  if(![s.retail.categories,s.retail.customers,s.retail.staff,s.retail.shifts,s.retail.suppliers,s.retail.ingredients,s.retail.orders,s.retail.stockMovements,s.retail.ingredientMovements,s.retail.cashMovements,s.retail.purchases,s.retail.held,s.retail.refunds,s.retail.coupons].every(unique))return false;
  const skus=s.products.map(p=>p.sku?.trim().toLowerCase()).filter((v):v is string=>!!v),barcodes=s.products.map(p=>p.barcode?.trim()).filter((v):v is string=>!!v),couponCodes=s.retail.coupons.map(c=>c.code.toUpperCase());if(new Set(skus).size!==skus.length||new Set(barcodes).size!==barcodes.length||new Set(couponCodes).size!==couponCodes.length||Object.keys(s.cart).some(id=>s.products.find(p=>p.id===id)?.archived))return false;
  if(s.products.some(p=>!s.retail.categories.some(c=>c.id===productMeta(p).category)))return false;
  if(!hasCustomer(s.retail.customerId)||!hasStaff(s.retail.staffId)||Object.keys(s.retail.lineDiscounts).some(id=>!s.cart[id])||s.sales.some(sale=>sale.lines.some(line=>!hasProduct(line.id))||!hasCustomer(sale.customerId)||!hasStaff(sale.staffId)))return false;
  if(s.retail.shifts.some(shift=>!hasStaff(shift.staffId))||new Set(s.retail.shifts.filter(shift=>!shift.endedAt).map(shift=>shift.staffId)).size!==s.retail.shifts.filter(shift=>!shift.endedAt).length)return false;
  if(s.retail.orders.some(o=>!s.sales.some(sale=>sale.id===o.saleId))||s.retail.stockMovements.some(m=>!hasProduct(m.productId))||s.retail.ingredientMovements.some(m=>!s.retail.ingredients.some(i=>i.id===m.ingredientId))||s.retail.purchases.some(o=>!hasProduct(o.productId)||!s.retail.suppliers.some(v=>v.id===o.supplierId)))return false;
  if(s.retail.held.some(o=>!Object.keys(o.cart).length||!hasCustomer(o.customerId)||!hasStaff(o.staffId)||Object.keys(o.cart).some(id=>!hasProduct(id))||Object.keys(o.lineDiscounts).some(id=>!o.cart[id])))return false;
  if(s.retail.recipes.some(r=>!hasProduct(r.productId)||!s.retail.ingredients.some(i=>i.id===r.ingredientId))||new Set(s.retail.recipes.map(r=>`${r.productId}\0${r.ingredientId}`)).size!==s.retail.recipes.length)return false;
  if(s.retail.refunds.some(r=>{const sale=s.sales.find(x=>x.id===r.saleId);return !sale||sale.voidedAt!==null||!(s.session?.id===r.sessionId||s.closures.some(c=>c.id===r.sessionId))||!sale.lines.some(l=>l.id===r.productId)||r.cash>r.amount}))return false;
  return s.sales.every(sale=>{if((sale.customerId&&sale.points!==Math.floor(sale.total/100))||(!sale.customerId&&(sale.points!==0||sale.redeemed!==0))||(sale.redeemed!==0&&(sale.redeemed!==100||sale.discount!==10))||sale.usage.some(u=>!sale.lines.some(l=>l.id===u.productId)||!s.retail.ingredients.some(i=>i.id===u.ingredientId)))return false;const returns=s.retail.refunds.filter(r=>r.saleId===sale.id),quantities:Record<string,number>={};let total=0;for(const r of returns){const line=sale.lines.find(l=>l.id===r.productId),before=quantities[r.productId]||0;if(!line||before+r.qty>line.qty)return false;const expected=allocatedRefund(sale,r.productId,before,r.qty,total);if(!expected||r.amount!==expected.amount||r.cash!==expected.cash)return false;quantities[r.productId]=before+r.qty;total+=r.amount}return total<=sale.total});
 },'Invalid retail relationships');
export type State=z.infer<typeof stateSchema>;
export type Product=z.infer<typeof productSchema>;
export type Sale=z.infer<typeof saleSchema>;
export type Closure=z.infer<typeof closureSchema>;
export const STORAGE_KEY='counterfield-vite-demo-v1';

export const catalog:Record<string,{en:string;es:string;category:Category;image:number}>={
  espresso:{en:'Espresso',es:'Espresso',category:'coffee',image:0},flatwhite:{en:'Flat white',es:'Flat white',category:'coffee',image:1},
  icedlatte:{en:'Iced latte',es:'Latte frío',category:'coffee',image:2},croissant:{en:'Croissant',es:'Croissant',category:'bakery',image:3},
  cinnamon:{en:'Cinnamon roll',es:'Rollo de canela',category:'bakery',image:4},sandwich:{en:'Sandwich',es:'Sándwich',category:'food',image:5},
};
export function productMeta(p:Product){const base=catalog[p.id];return {es:p.name||base?.es||p.id,en:p.name||base?.en||p.id,category:p.category||base?.category||'food',image:base?.image??null}}
export function initialState(now:string,id:string):State {return {version:1,revision:0,currency:'USD',role:'manager',retail:emptyRetail(),products:[{id:'espresso',cents:250,stock:18},{id:'flatwhite',cents:375,stock:14},{id:'icedlatte',cents:425,stock:12},{id:'croissant',cents:300,stock:10},{id:'cinnamon',cents:350,stock:8},{id:'sandwich',cents:650,stock:6}],cart:{},discount:0,session:{id,opening:0,openedAt:now},sales:[],closures:[]};}
export function parseCents(value:string,max=10_000_000_000):number|null {
  const match=value.trim().match(/^(\d{1,10})(?:[.,](\d{1,2}))?$/);if(!match)return null;
  const cents=BigInt(match[1])*100n+BigInt((match[2]||'').padEnd(2,'0'));
  return cents<=BigInt(max)?Number(cents):null;
}
export function cartSubtotal(s:State){return Object.entries(s.cart).reduce((sum,[id,qty])=>sum+(s.products.find(p=>p.id===id)?.cents||0)*qty,0)}
export function cartBreakdown(s:State){return amountBreakdown(Object.entries(s.cart).map(([id,qty])=>({qty,cents:s.products.find(p=>p.id===id)?.cents||0,discount:s.retail.lineDiscounts[id]||0})),s.discount,s.retail.taxRate)}
export function cartTotal(s:State){return cartBreakdown(s).total}
export function cartCount(s:State){return Object.values(s.cart).reduce((sum,qty)=>sum+qty,0)}
export function currentSales(s:State){return s.session?s.sales.filter(sale=>sale.sessionId===s.session!.id&&!sale.voidedAt):[]}
export function expectedCash(s:State){return (s.session?.opening||0)+currentSales(s).reduce((sum,sale)=>sum+sale.total-sale.card,0)-(s.session?s.retail.refunds.filter(r=>r.sessionId===s.session?.id).reduce((n,r)=>n+r.cash,0):0)+(s.session?s.retail.cashMovements.filter(m=>m.sessionId===s.session?.id).reduce((n,m)=>n+m.amount,0):0)}
export function changeCart(s:State,id:ProductId,delta:1|-1):Result<State>{const p=s.products.find(item=>item.id===id);if(!p||p.archived)return fail('not-found');const n=(s.cart[id]||0)+delta;if(n>p.stock)return fail('stock');const cart={...s.cart};if(n<=0)delete cart[id];else cart[id]=n;const lineDiscounts={...s.retail.lineDiscounts};if(n<=0)delete lineDiscounts[id];return {ok:true,value:{...s,cart,retail:{...s.retail,lineDiscounts}}}}
export function editProduct(s:State,id:ProductId,cents:number,stock:number):Result<State>{if(!Number.isInteger(cents)||cents<0||cents>10_000_000||!Number.isInteger(stock)||stock<0||stock>100_000)return fail('amount');if(stock<(s.cart[id]||0))return fail('cart-stock');if(!s.products.some(p=>p.id===id))return fail('not-found');return {ok:true,value:{...s,products:s.products.map(p=>p.id===id?{...p,cents,stock}:p)}}}
export function completeSale(s:State,cash:number,id:string,at:string,card=0):Result<{state:State;sale:Sale}>{
  if(!s.session)return fail('closed');if(!cartCount(s))return fail('empty');if(s.sales.length>=5000)return fail('limit');if(s.sales.some(sale=>sale.id===id))return fail('duplicate');
  const lines=Object.entries(s.cart).map(([id,qty])=>{const p=s.products.find(item=>item.id===id);const recipes=s.retail.recipes.filter(r=>r.productId===id),recipeCost=recipes.length&&recipes.every(r=>s.retail.ingredients.find(i=>i.id===r.ingredientId)?.cost!==undefined)?recipes.reduce((sum,r)=>sum+r.amount*(s.retail.ingredients.find(i=>i.id===r.ingredientId)?.cost||0),0):undefined;return p?{id:p.id,name:p.name,variant:p.variant,category:productMeta(p).category,qty,cents:p.cents,cost:p.cost??recipeCost,discount:s.retail.lineDiscounts[p.id]||0 as 0|5|10}:null});
  if(lines.some(line=>!line))return fail('not-found');const valid=lines.filter((line):line is NonNullable<typeof line>=>line!==null);
  if(valid.some(line=>line.qty>(s.products.find(p=>p.id===line.id)?.stock||0)))return fail('stock');
  const subtotal=cartSubtotal(s),total=cartTotal(s);if(!Number.isInteger(card)||card<0||card>total||!Number.isInteger(cash)||cash<total-card||cash>10_000_000_000)return fail('cash');
  const usage=s.retail.recipes.flatMap(recipe=>{const qty=s.cart[recipe.productId]||0;return qty?[{productId:recipe.productId,ingredientId:recipe.ingredientId,amount:recipe.amount*qty}]:[]});
  if(usage.some(entry=>!s.retail.ingredients.some(i=>i.id===entry.ingredientId))||s.retail.ingredients.some(i=>usage.filter(u=>u.ingredientId===i.id).reduce((n,u)=>n+u.amount,0)>i.stock))return fail('stock');
  const customer=s.retail.customers.find(c=>c.id===s.retail.customerId),points=customer?Math.floor(total/100):0,redeemed=s.retail.redeemPoints?100:0;if(redeemed&&(!customer||customer.points<redeemed||s.discount!==10))return fail('amount');
  const sale:Sale={id,sessionId:s.session.id,at,currency:s.currency,lines:valid,subtotal,discount:s.discount,total,cash,card,storeName:s.retail.storeName,receiptNote:s.retail.receiptNote,taxRate:s.retail.taxRate,customerId:customer?.id||null,staffId:s.retail.staffId,points,redeemed,usage,voidedAt:null,voidReason:''};
  const products=s.products.map(p=>({...p,stock:p.stock-(s.cart[p.id]||0)}));
  const retail={...s.retail,customers:s.retail.customers.map(c=>c.id===customer?.id?{...c,points:c.points+points-redeemed}:c),ingredients:s.retail.ingredients.map(i=>({...i,stock:i.stock-usage.filter(u=>u.ingredientId===i.id).reduce((n,u)=>n+u.amount,0)})),orders:[...s.retail.orders,{id,saleId:id,at,kind:s.retail.kind,note:s.retail.note,status:'pending' as const}],ingredientMovements:[...s.retail.ingredientMovements,...usage.map((entry,index)=>({id:`sale-${id.slice(0,45)}-${index}`,at,ingredientId:entry.ingredientId,delta:-entry.amount,reason:'Venta de demo'}))],stockMovements:[...s.retail.stockMovements,...valid.map((line,index)=>({id:`${id.slice(0,55)}-${index}`,at,productId:line.id,delta:-line.qty,reason:'Venta de demo'}))],recent:[...new Set([...valid.map(l=>l.id),...s.retail.recent])].slice(0,10),customerId:null,redeemPoints:false,note:'',lineDiscounts:{}};
  return {ok:true,value:{state:{...s,retail,products,cart:{},discount:0,sales:[...s.sales,sale]},sale}};
}
export function voidSale(s:State,id:string,reason:string,at:string):Result<State>{
  const sale=s.sales.find(item=>item.id===id);if(!sale)return fail('not-found');if(sale.voidedAt)return fail('already-void');if(s.retail.refunds.some(r=>r.saleId===id))return fail('returned');if(!s.session||sale.sessionId!==s.session.id)return fail('closed-sale');
  if(!reason.trim()||reason.trim().length>160)return fail('amount');
  if(sale.total-sale.card>expectedCash(s))return fail('cash');
  if(sale.lines.some(line=>(s.products.find(p=>p.id===line.id)?.stock??100_001)+line.qty>100_000))return fail('stock');
  const products=s.products.map(p=>({...p,stock:p.stock+(sale.lines.find(line=>line.id===p.id)?.qty||0)}));
  const retail={...s.retail,customers:s.retail.customers.map(c=>c.id===sale.customerId?{...c,points:c.points-sale.points+sale.redeemed}:c),ingredients:s.retail.ingredients.map(i=>({...i,stock:i.stock+sale.usage.filter(u=>u.ingredientId===i.id).reduce((n,u)=>n+u.amount,0)})),orders:s.retail.orders.map(o=>o.saleId===id?{...o,status:'cancelled' as const}:o),ingredientMovements:[...s.retail.ingredientMovements,...sale.usage.map((entry,index)=>({id:`void-${id.slice(0,45)}-${index}`,at,ingredientId:entry.ingredientId,delta:entry.amount,reason:'Anulación de demo'}))],stockMovements:[...s.retail.stockMovements,...sale.lines.map((line,index)=>({id:`void-${id.slice(0,48)}-${index}`,at,productId:line.id,delta:line.qty,reason:'Anulación de demo'}))]};
  return {ok:true,value:{...s,retail,products,sales:s.sales.map(x=>x.id===id?{...x,voidedAt:at,voidReason:reason.trim()}:x)}};
}
/** A return distributes recorded discounts and tax proportionally, using exact integer cents. */
export function refundLine(s:State,saleId:string,productId:string,qty:number,reason:string,id:string,at:string):Result<State>{
 const sale=s.sales.find(x=>x.id===saleId),line=sale?.lines.find(x=>x.id===productId);
 if(!sale||!line)return fail('not-found');if(sale.voidedAt)return fail('already-void');if(!s.session)return fail('closed');
 if(!Number.isInteger(qty)||qty<1||!reason.trim()||reason.trim().length>160)return fail('amount');
 if(s.retail.refunds.some(r=>r.id===id))return fail('duplicate');
 const before=s.retail.refunds.filter(r=>r.saleId===saleId&&r.productId===productId).reduce((n,r)=>n+r.qty,0);if(before+qty>line.qty)return fail('amount');
 const previous=s.retail.refunds.filter(r=>r.saleId===saleId).reduce((n,r)=>n+r.amount,0),allocation=allocatedRefund(sale,productId,before,qty,previous);if(!allocation)return fail('not-found');const {amount,cash}=allocation;if(cash>expectedCash(s))return fail('cash');
 const product=s.products.find(p=>p.id===productId);if(!product||product.stock+qty>100_000)return fail('stock');
 const refund={id,saleId,sessionId:s.session.id,at,productId,qty,amount,cash,reason:reason.trim()};
 const pointsBack=Math.floor(Math.max(0,sale.total-previous)/100)-Math.floor(Math.max(0,sale.total-previous-amount)/100),fullyReturned=sale.lines.every(l=>s.retail.refunds.filter(r=>r.saleId===saleId&&r.productId===l.id).reduce((n,r)=>n+r.qty,0)+(l.id===productId?qty:0)===l.qty);
 const retail={...s.retail,refunds:[...s.retail.refunds,refund],orders:s.retail.orders.map(o=>o.saleId===saleId&&fullyReturned?{...o,status:'cancelled' as const}:o),ingredientMovements:[...s.retail.ingredientMovements,...sale.usage.filter(u=>u.productId===productId).map((entry,index)=>({id:`refund-${id.slice(0,42)}-${index}`,at,ingredientId:entry.ingredientId,delta:entry.amount*qty/line.qty,reason:'Devolución de demo'}))],customers:s.retail.customers.map(c=>c.id===sale.customerId?{...c,points:c.points-pointsBack+(fullyReturned?sale.redeemed:0)}:c),ingredients:s.retail.ingredients.map(i=>({...i,stock:i.stock+sale.usage.filter(u=>u.productId===productId&&u.ingredientId===i.id).reduce((n,u)=>n+u.amount*qty/line.qty,0)})),stockMovements:[...s.retail.stockMovements,{id,at,productId,delta:qty,reason:'Devolución de demo'}]};
 return {ok:true,value:{...s,retail,products:s.products.map(p=>p.id===productId?{...p,stock:p.stock+qty}:p)}};
}
export function openSession(s:State,opening:number,id:string,at:string):Result<State>{if(s.session)return fail('closed');if(s.closures.some(item=>item.id===id))return fail('duplicate');if(!Number.isInteger(opening)||opening<0||opening>10_000_000_000)return fail('amount');return {ok:true,value:{...s,session:{id,opening,openedAt:at}}}}
export function closeSession(s:State,counted:number,at:string):Result<State>{if(!s.session)return fail('closed');if(s.closures.length>=1000)return fail('limit');if(!Number.isInteger(counted)||counted<0||counted>10_000_000_000)return fail('amount');const sales=currentSales(s),salesTotal=sales.reduce((sum,x)=>sum+x.total,0)-s.retail.refunds.filter(r=>r.sessionId===s.session?.id).reduce((n,r)=>n+r.amount,0),cashSales=sales.reduce((sum,x)=>sum+x.total-x.card,0)-s.retail.refunds.filter(r=>r.sessionId===s.session?.id).reduce((n,r)=>n+r.cash,0),cashAdjustments=s.retail.cashMovements.filter(m=>m.sessionId===s.session?.id).reduce((n,m)=>n+m.amount,0),closure:Closure={id:s.session.id,openedAt:s.session.openedAt,closedAt:at,opening:s.session.opening,expected:s.session.opening+cashSales+cashAdjustments,counted,salesTotal,cashSales,cashAdjustments,salesCount:sales.length,currency:s.currency};return {ok:true,value:{...s,session:null,closures:[...s.closures,closure]}}}
export function setCurrency(s:State,currency:Currency):Result<State>{if(s.sales.length||s.closures.length||cartCount(s)||(s.session?.opening||0)!==0)return fail('currency');return {ok:true,value:{...s,currency}}}
