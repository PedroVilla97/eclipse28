import { sql } from 'drizzle-orm';

import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  check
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