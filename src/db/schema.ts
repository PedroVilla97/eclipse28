import { sql } from 'drizzle-orm';

import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  check,
  uuid,
  pgEnum
} from 'drizzle-orm/pg-core';

export const products = pgTable('products', {

  id: serial('id').primaryKey(),

  name: varchar('name', {
    length: 255
  }).notNull(),

  slug: varchar('slug', {
    length: 255
  }).notNull().unique(),

  description: text('description'),

  priceCents: integer('price_cents').notNull(),

  currency: varchar('currency', {
    length: 3
  }).default('AUD').notNull(),

  stock: integer('stock').default(0).notNull(),

  imageUrl: text('image_url'),

  active: boolean('active').default(true).notNull(),

  createdAt: timestamp('created_at')
    .defaultNow()
    .notNull()

}, (table) => [

  check('positive_price', sql`${table.priceCents} >= 0`),

  check('positive_stock', sql`${table.stock} >= 0`)

]);

export const orderStatus = pgEnum('order_status', [
  'pending_payment',
  'paid',
  'cancelled'
]);

export const orders = pgTable('orders', {

  id: uuid('id').primaryKey(),

  status: orderStatus('status')
    .default('pending_payment')
    .notNull(),

  totalCents: integer('total_cents')
    .default(0)
    .notNull(),

  currency: varchar('currency', {
    length: 3
  }).default('AUD').notNull(),

  createdAt: timestamp('created_at', {
    withTimezone: true
  }).defaultNow().notNull(),

  paidAt: timestamp('paid_at', {
    withTimezone: true
  }),

  cancelledAt: timestamp('cancelled_at', {
    withTimezone: true
  })

}, table => [

  check(
    'orders_positive_total',
    sql`${table.totalCents} >= 0`
  )

]);

export const orderItems = pgTable('order_items', {

  id: serial('id').primaryKey(),

  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id),

  productId: integer('product_id')
    .notNull()
    .references(() => products.id),

  productName: varchar('product_name', {
    length: 255
  }).notNull(),

  quantity: integer('quantity').notNull(),

  unitPriceCents: integer('unit_price_cents')
    .notNull()

}, table => [

  check(
    'order_items_positive_quantity',
    sql`${table.quantity} > 0`
  ),

  check(
    'order_items_positive_price',
    sql`${table.unitPriceCents} >= 0`
  )

]);

export const payments = pgTable('payments', {

  orderId: uuid('order_id')
    .primaryKey()
    .references(() => orders.id),

  provider: varchar('provider', {
    length: 50
  }).notNull(),

  reference: varchar('reference', {
    length: 255
  }).unique().notNull(),

  amountCents: integer('amount_cents')
    .notNull(),

  currency: varchar('currency', {
    length: 3
  }).notNull(),

  createdAt: timestamp('created_at', {
    withTimezone: true
  }).defaultNow().notNull()

});