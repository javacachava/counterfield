import {productMeta,type Product,type Result,type State} from './domain.ts';

const fail=(error:'amount'|'stock'|'empty'|'closed'|'not-found'|'duplicate'|'cart-stock'):Result<never>=>({ok:false,error});
const ok=(value:State):Result<State>=>({ok:true,value});

export function saveProduct(s:State,product:Product,at:string,movementId:string):Result<State>{
 if(!product.id||!(product.name?.trim()||productMeta(product).es)||!Number.isInteger(product.cents)||product.cents<0||product.cents>10_000_000||!Number.isInteger(product.stock)||product.stock<0||product.stock>100_000)return fail('amount');
 const previous=s.products.find(p=>p.id===product.id),sku=product.sku?.trim().toLowerCase(),barcode=product.barcode?.trim();
 if((sku&&s.products.some(p=>p.id!==product.id&&p.sku?.toLowerCase()===sku))||(barcode&&s.products.some(p=>p.id!==product.id&&p.barcode===barcode)))return fail('duplicate');
 if((s.cart[product.id]||0)>product.stock)return fail('cart-stock');
 const delta=product.stock-(previous?.stock||0),movement=delta?[{id:movementId,at,productId:product.id,delta,reason:previous?'Ajuste de inventario':'Inventario inicial'}]:[];
 return ok({...s,products:previous?s.products.map(p=>p.id===product.id?product:p):[...s.products,product],retail:{...s.retail,stockMovements:[...s.retail.stockMovements,...movement]}});
}
export function archiveProduct(s:State,id:string):Result<State>{
 const p=s.products.find(p=>p.id===id);if(!p)return fail('not-found');if(s.cart[id])return fail('cart-stock');
 return ok({...s,products:s.products.map(p=>p.id===id?{...p,archived:!p.archived}:p)});
}
export function adjustStock(s:State,productId:string,delta:number,reason:string,id:string,at:string):Result<State>{
 const product=s.products.find(p=>p.id===productId);if(!product)return fail('not-found');
 if(!Number.isInteger(delta)||delta===0||Math.abs(delta)>100_000||!reason.trim())return fail('amount');
 const stock=product.stock+delta;if(stock<0||stock>100_000)return fail('stock');if(stock<(s.cart[productId]||0))return fail('cart-stock');
 return ok({...s,products:s.products.map(p=>p.id===productId?{...p,stock}:p),retail:{...s.retail,stockMovements:[...s.retail.stockMovements,{id,at,productId,delta,reason:reason.trim()}]}});
}
export function holdOrder(s:State,id:string,at:string):Result<State>{
 if(!Object.keys(s.cart).length)return fail('empty');if(s.retail.held.some(x=>x.id===id))return fail('duplicate');
 const order={id,at,cart:s.cart,discount:s.discount,lineDiscounts:s.retail.lineDiscounts,redeemPoints:s.retail.redeemPoints,customerId:s.retail.customerId,staffId:s.retail.staffId,kind:s.retail.kind,note:s.retail.note};
 return ok({...s,cart:{},discount:0,retail:{...s.retail,held:[...s.retail.held,order],customerId:null,redeemPoints:false,note:'',lineDiscounts:{}}});
}
export function resumeOrder(s:State,id:string):Result<State>{
 const order=s.retail.held.find(o=>o.id===id);if(!order)return fail('not-found');if(Object.keys(s.cart).length)return fail('cart-stock');
 if(Object.entries(order.cart).some(([id,qty])=>{const p=s.products.find(p=>p.id===id);return !p||p.archived||p.stock<qty}))return fail('stock');
 return ok({...s,cart:order.cart,discount:order.discount,retail:{...s.retail,held:s.retail.held.filter(o=>o.id!==id),customerId:order.customerId,staffId:s.retail.staff.some(x=>x.id===order.staffId&&x.active)?order.staffId:null,redeemPoints:order.redeemPoints,kind:order.kind,note:order.note,lineDiscounts:order.lineDiscounts}});
}
export function updateOrder(s:State,id:string):Result<State>{
 const order=s.retail.orders.find(o=>o.id===id);if(!order)return fail('not-found');
 const next={pending:'preparing',preparing:'ready',ready:'delivered',delivered:'delivered',cancelled:'cancelled'} as const;
 if(order.status==='delivered'||order.status==='cancelled')return fail('amount');
 return ok({...s,retail:{...s.retail,orders:s.retail.orders.map(o=>o.id===id?{...o,status:next[o.status]}:o)}});
}
export function moveCash(s:State,amount:number,reason:string,id:string,at:string):Result<State>{
 if(!s.session)return fail('closed');if(!Number.isInteger(amount)||!amount||Math.abs(amount)>10_000_000_000||!reason.trim())return fail('amount');
 const fromSales=s.sales.filter(x=>x.sessionId===s.session!.id&&!x.voidedAt).reduce((n,x)=>n+x.total-x.card,0),refunded=s.retail.refunds.filter(r=>r.sessionId===s.session!.id).reduce((n,r)=>n+r.cash,0),movements=s.retail.cashMovements.filter(m=>m.sessionId===s.session!.id).reduce((n,m)=>n+m.amount,0);
 if(s.session.opening+fromSales-refunded+movements+amount<0)return fail('amount');
 return ok({...s,retail:{...s.retail,cashMovements:[...s.retail.cashMovements,{id,sessionId:s.session.id,at,amount,reason:reason.trim()}]}});
}
export function receivePurchase(s:State,id:string,at:string):Result<State>{
 const purchase=s.retail.purchases.find(p=>p.id===id);if(!purchase)return fail('not-found');if(purchase.receivedAt)return fail('duplicate');
 const product=s.products.find(p=>p.id===purchase.productId);if(!product)return fail('not-found');if(product.stock+purchase.qty>100_000)return fail('stock');
 return ok({...s,products:s.products.map(p=>p.id===product.id?{...p,stock:p.stock+purchase.qty,cost:purchase.cost}:p),retail:{...s.retail,purchases:s.retail.purchases.map(p=>p.id===id?{...p,receivedAt:at}:p),stockMovements:[...s.retail.stockMovements,{id:`purchase-${id}`.slice(0,80),at,productId:product.id,delta:purchase.qty,reason:'Recepción de compra'}]}});
}
export function listProductNames(s:State){return s.products.map(p=>({id:p.id,name:productMeta(p).es}))}
