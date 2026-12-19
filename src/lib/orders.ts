import { db } from '../db';

import {
  products,
  orders,
  orderItems,
  payments
} from '../db/schema';

import {
  eq,
  and,
  gte,
  sql
} from 'drizzle-orm';

import { randomUUID } from 'node:crypto';

import type { CartItem } from './local-cart';


export async function createOrder(
  orderId: string,
  items: CartItem[]
) {

  if (items.length === 0) {
    throw new Error('Empty cart');
  }

  if (items.some(item =>
    !Number.isInteger(item.productId) ||
    item.productId < 1 ||
    !Number.isInteger(item.quantity) ||
    item.quantity < 1 ||
    item.quantity > 999
  )) {
    throw new Error('Invalid cart');
  }

  if (new Set(items.map(item => item.productId)).size
      !== items.length) {
    throw new Error('Duplicate cart items');
  }

  return await db.transaction(async tx => {

    const [created] = await tx
      .insert(orders)
      .values({
        id: orderId,
        status: 'pending_payment',
        totalCents: 0,
        currency: 'AUD'
      })
      .onConflictDoNothing({
        target: orders.id
      })
      .returning();

    // Evita crear el mismo pedido dos veces.
    if (!created) {
      return orderId;
    }

    let totalCents = 0;

    // Ordenamos los productos para mantener
    // un orden consistente al reservar el stock.
    const sortedItems = [...items].sort(
      (a, b) => a.productId - b.productId
    );

    for (const item of sortedItems) {

      const [product] = await tx
        .update(products)
        .set({
          stock: sql`${products.stock} - ${item.quantity}`
        })
        .where(
          and(
            eq(products.id, item.productId),
            eq(products.active, true),
            eq(products.currency, 'AUD'),
            gte(products.stock, item.quantity)
          )
        )
        .returning();

      if (!product) {
        throw new Error(
          'Product unavailable or insufficient stock'
        );
      }

      totalCents +=
        product.priceCents * item.quantity;

      await tx.insert(orderItems).values({

        orderId,

        productId: product.id,

        productName: product.name,

        quantity: item.quantity,

        unitPriceCents: product.priceCents

      });

    }

    if (
      totalCents <= 0 ||
      totalCents > 2147483647
    ) {
      throw new Error('Invalid order total');
    }

    await tx
      .update(orders)
      .set({ totalCents })
      .where(eq(orders.id, orderId));

    return orderId;

  });

}

export async function getOrder(orderId: string) {

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId));

  if (!order) {
    return null;
  }

  const lines = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  return {
    ...order,
    lines
  };

}

export async function confirmMockPayment(
  orderId: string
) {

  await db.transaction(async tx => {

    const [order] = await tx
      .update(orders)
      .set({
        status: 'paid',
        paidAt: new Date()
      })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.status, 'pending_payment')
        )
      )
      .returning();

    if (!order) {
      return;
    }

    await tx.insert(payments).values({

      orderId,

      provider: 'mock',

      reference: `MOCK-${randomUUID()}`,

      amountCents: order.totalCents,

      currency: order.currency

    });

  });

}

export async function cancelOrder(orderId: string) {

  await db.transaction(async tx => {

    const [order] = await tx
      .update(orders)
      .set({
        status: 'cancelled',
        cancelledAt: new Date()
      })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.status, 'pending_payment')
        )
      )
      .returning();

    if (!order) {
      return;
    }

    const lines = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId))
      .orderBy(orderItems.productId);

    for (const line of lines) {

      await tx
        .update(products)
        .set({
          stock: sql`${products.stock} + ${line.quantity}`
        })
        .where(
          eq(products.id, line.productId)
        );

    }

  });

}