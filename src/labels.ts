import {catalog,type Category,type Currency,type ErrorCode,type Locale,type ProductId,type Product} from './domain';
export type View='register'|'orders'|'inventory'|'management'|'history'|'cash'|'reports'|'settings';
export const names:Record<View,[string,string]>={register:['Caja','Register'],orders:['Pedidos','Orders'],management:['Gestión','Management'],inventory:['Inventario','Inventory'],history:['Historial de ventas','Sales history'],cash:['Caja de efectivo','Cash drawer'],reports:['Reportes','Reports'],settings:['Ajustes','Settings']};
export const categoryLabels:Record<Category,[string,string]>={coffee:['Café','Coffee'],bakery:['Panadería','Bakery'],food:['Comida','Food']};
export function categoryName(locale:Locale,id:string,categories:{id:string;es:string;en:string}[]){return categories.find(c=>c.id===id)?.[locale]||categoryLabels[id]?.[locale==='en'?1:0]||id}
export function tr(locale:Locale,es:string,en:string){return locale==='en'?en:es}
export function productName(locale:Locale,id:ProductId,products?:readonly Product[]){return products?.find(p=>p.id===id)?.name||catalog[id]?.[locale]||id}
export function money(locale:Locale,currency:Currency,cents:number){return new Intl.NumberFormat(locale==='en'?'en-US':'es-SV',{style:'currency',currency}).format(cents/100)}
export function timestamp(locale:Locale,iso:string){return new Intl.DateTimeFormat(locale==='en'?'en-US':'es-SV',{dateStyle:'medium',timeStyle:'short'}).format(new Date(iso))}
export function errorText(locale:Locale,code:ErrorCode){const map:Record<ErrorCode,[string,string]>={
 'not-found':['No se encontró el artículo de prueba.','Sample item was not found.'],stock:['Las existencias de prueba no son suficientes.','Sample stock is insufficient.'],
 'cart-stock':['Las existencias no pueden ser menores que la cantidad del carrito.','Stock cannot be lower than the quantity in the cart.'],
 empty:['Añade productos al pedido de prueba.','Add items to the sample order.'],closed:['Abre primero la caja de demo.','Open the demo register first.'],
 cash:['Ingresa un monto de demo suficiente y válido.','Enter a valid sample cash amount at least equal to the total.'],amount:['Revisa el importe, la cantidad o el motivo.','Check the amount, quantity or reason.'],
 returned:['Esta venta tiene devoluciones. Devuelve las unidades restantes por separado.','This sale has returns. Return the remaining units separately.'],
 'already-void':['Esta venta de prueba ya fue anulada.','This sample sale was already voided.'],'closed-sale':['Solo se anulan ventas de la sesión de demo abierta.','Only sales from the open demo session can be voided.'],
 limit:['Se alcanzó el límite local de esta demostración.','This demonstration reached its local limit.'],currency:['Solo puedes cambiar la moneda antes de pedidos, ventas o cierres de ejemplo.','Currency can only change before sample orders, sales or closures.'],duplicate:['Esta operación de prueba ya existe.','This sample operation already exists.'],
 };return map[code][locale==='en'?1:0]}
