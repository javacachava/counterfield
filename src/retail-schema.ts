import {z} from 'zod';

const id=z.string().trim().min(1).max(80);
const text=z.string().trim().max(160);
const date=z.string().min(1).max(40).refine(v=>Number.isFinite(Date.parse(v)));
const nonnegative=z.number().int().min(0).max(10_000_000_000);
const quantity=z.number().int().min(1).max(100_000);
export const customerSchema=z.object({id,name:text.min(1),points:z.number().int().min(-100_000_000).max(100_000_000),notes:text.default('')});
export const staffSchema=z.object({id,name:text.min(1),role:z.enum(['admin','manager','cashier','barista']),active:z.boolean().default(true)});
export const shiftSchema=z.object({id,staffId:id,startedAt:date,endedAt:date.nullable()}).refine(x=>!x.endedAt||Date.parse(x.endedAt)>=Date.parse(x.startedAt));
export const supplierSchema=z.object({id,name:text.min(1),note:text.default('')});
export const ingredientSchema=z.object({id,name:text.min(1),unit:text.min(1).max(20),stock:nonnegative,cost:nonnegative.optional()});
export const recipeSchema=z.object({productId:id,ingredientId:id,amount:quantity});
export const orderSchema=z.object({id,saleId:id,at:date,kind:z.enum(['takeaway','dinein']),note:text,status:z.enum(['pending','preparing','ready','delivered','cancelled'])});
export const stockMovementSchema=z.object({id,at:date,productId:id,delta:z.number().int().min(-100_000).max(100_000),reason:text.min(1)});
export const ingredientMovementSchema=z.object({id,at:date,ingredientId:id,delta:z.number().int().min(-10_000_000_000).max(10_000_000_000).refine(v=>v!==0),reason:text.min(1)});
export const cashMovementSchema=z.object({id,sessionId:id,at:date,amount:z.number().int().min(-10_000_000_000).max(10_000_000_000).refine(v=>v!==0),reason:text.min(1)});
export const purchaseSchema=z.object({id,supplierId:id,productId:id,qty:quantity,cost:nonnegative,at:date,receivedAt:date.nullable()});
export const heldOrderSchema=z.object({id,at:date,cart:z.record(id,quantity),discount:z.union([z.literal(0),z.literal(5),z.literal(10)]),lineDiscounts:z.record(id,z.union([z.literal(0),z.literal(5),z.literal(10)])).default({}),redeemPoints:z.boolean().default(false),customerId:id.nullable(),staffId:id.nullable().default(null),kind:z.enum(['takeaway','dinein']),note:text});
export const refundSchema=z.object({id,saleId:id,sessionId:id,at:date,productId:id,qty:quantity,amount:nonnegative,cash:nonnegative,reason:text.min(1)});
export const couponSchema=z.object({id,code:text.min(1).max(30),percent:z.union([z.literal(5),z.literal(10)])});
export const retailSchema=z.object({
 categories:z.array(z.object({id,es:text.min(1),en:text.min(1)})).min(1).max(100).default([{id:'coffee',es:'Café',en:'Coffee'},{id:'bakery',es:'Panadería',en:'Bakery'},{id:'food',es:'Comida',en:'Food'}]),customers:z.array(customerSchema).max(1000).default([]),staff:z.array(staffSchema).max(1000).default([]),shifts:z.array(shiftSchema).max(5000).default([]),suppliers:z.array(supplierSchema).max(1000).default([]),ingredients:z.array(ingredientSchema).max(1000).default([]),recipes:z.array(recipeSchema).max(5000).default([]),orders:z.array(orderSchema).max(5000).default([]),stockMovements:z.array(stockMovementSchema).max(10000).default([]),ingredientMovements:z.array(ingredientMovementSchema).max(10000).default([]),cashMovements:z.array(cashMovementSchema).max(10000).default([]),purchases:z.array(purchaseSchema).max(5000).default([]),held:z.array(heldOrderSchema).max(1000).default([]),refunds:z.array(refundSchema).max(10000).default([]),coupons:z.array(couponSchema).max(1000).default([]),
 customerId:id.nullable().default(null),redeemPoints:z.boolean().default(false),staffId:id.nullable().default(null),kind:z.enum(['takeaway','dinein']).default('takeaway'),note:text.default(''),favorites:z.array(id).max(1000).default([]),recent:z.array(id).max(10).default([]),
 lineDiscounts:z.record(id,z.union([z.literal(0),z.literal(5),z.literal(10)])).default({}),taxRate:z.number().int().min(0).max(30).default(0),storeName:text.min(1).default('Corner Shop'),receiptNote:text.default(''),theme:z.enum(['light','dark']).default('light')
});
export type Retail=z.infer<typeof retailSchema>;
export const emptyRetail=():Retail=>retailSchema.parse({});
