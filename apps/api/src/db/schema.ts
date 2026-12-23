import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { createSelectSchema } from "drizzle-zod";
import z from "zod";
import { user } from "./auth-schema";

export const storesTable = pgTable(
  "stores",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: varchar({ length: 255 }).notNull(),
    slug: varchar({ length: 255 }).notNull().unique(),
    backgroundColor: varchar("background_color", { length: 7 }).notNull().default("#0a0a0a"),
    accentColor: varchar("accent_color", { length: 7 }).notNull().default("#ffffff"),
    ownerId: text("owner_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("stores_owner_id_idx").on(table.ownerId)],
);

export const categoriesTable = pgTable(
  "categories",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    storeId: integer("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    name: varchar({ length: 255 }).notNull(),
  },
  (table) => [
    uniqueIndex("categories_store_name_idx").on(table.storeId, table.name),
    index("categories_store_id_idx").on(table.storeId),
  ],
);

export const productsTable = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    storeId: integer("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").references(() => categoriesTable.id, {
      onDelete: "set null",
    }),
    name: varchar({ length: 255 }).notNull(),
    description: text(),
    priceCents: integer("price_cents").notNull(),
    image: text(),
  },
  (table) => [
    index("products_store_id_idx").on(table.storeId),
    index("products_category_id_idx").on(table.categoryId),
    check("products_price_cents_check", sql`${table.priceCents} >= 0`),
  ],
);

export const productOptionsTable = pgTable(
  "product_options",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    name: varchar({ length: 255 }).notNull(),
  },
  (table) => [
    uniqueIndex("product_options_product_name_idx").on(table.productId, table.name),
    index("product_options_product_id_idx").on(table.productId),
  ],
);

export const productOptionValuesTable = pgTable(
  "product_option_values",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    optionId: integer("option_id")
      .notNull()
      .references(() => productOptionsTable.id, { onDelete: "cascade" }),
    value: varchar({ length: 255 }).notNull(),
  },
  (table) => [
    uniqueIndex("product_option_values_option_value_idx").on(table.optionId, table.value),
    index("product_option_values_option_id_idx").on(table.optionId),
  ],
);

export type SelectedOption = {
  optionName: string;
  value: string;
};

export const cartsTable = pgTable(
  "carts",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    storeId: integer("store_id")
      .notNull()
      .references(() => storesTable.id, { onDelete: "cascade" }),
    token: varchar({ length: 128 }).notNull(),
  },
  (table) => [
    uniqueIndex("carts_store_token_idx").on(table.storeId, table.token),
    index("carts_store_id_idx").on(table.storeId),
  ],
);

export const cartItemsTable = pgTable(
  "cart_items",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    cartId: integer("cart_id")
      .notNull()
      .references(() => cartsTable.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    quantity: integer().notNull().default(1),
    variantKey: varchar("variant_key", { length: 512 }).notNull().default(""),
    selectedOptions: jsonb("selected_options")
      .$type<SelectedOption[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
  },
  (table) => [
    uniqueIndex("cart_items_cart_product_variant_idx").on(
      table.cartId,
      table.productId,
      table.variantKey,
    ),
    index("cart_items_cart_id_idx").on(table.cartId),
    check("cart_items_quantity_check", sql`${table.quantity} > 0`),
  ],
);

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug must be at least 2 characters")
  .max(255, "Slug must be at most 255 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug may only contain lowercase letters, numbers, and single hyphens",
  );

export const newStoreSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Store name must be at least 2 characters")
    .max(255, "Store name must be at most 255 characters"),
  slug: slugSchema,
});

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex code like #0a0a0a")
  .transform((value) => value.toLowerCase());

export const themeInputSchema = z.object({
  backgroundColor: hexColorSchema,
  accentColor: hexColorSchema,
});

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(255, "Category name must be at most 255 characters"),
});

export const productOptionInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Option name is required")
    .max(255, "Option name must be at most 255 characters"),
  values: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Option value cannot be empty")
        .max(255, "Option value must be at most 255 characters"),
    )
    .min(1, "Each option needs at least one value")
    .max(50, "Too many values for one option"),
});

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(255, "Product name must be at most 255 characters"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2000 characters")
    .optional()
    .nullable()
    .transform((value) => (value ? value : null)),
  priceCents: z
    .number()
    .int("Price must be a whole number of cents")
    .min(0, "Price cannot be negative")
    .max(100_000_000, "Price is too large"),
  image: z
    .string()
    .trim()
    .max(2048, "Image URL is too long")
    .optional()
    .nullable()
    .transform((value) => (value ? value : null)),
  categoryId: z
    .number()
    .int()
    .positive()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  options: z.array(productOptionInputSchema).max(10, "Too many options").optional().default([]),
});

export const cartSelectionSchema = z.object({
  optionId: z.number().int().positive(),
  valueId: z.number().int().positive(),
});

export const cartItemAddSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99).optional().default(1),
  selections: z.array(cartSelectionSchema).max(20).optional().default([]),
});

export const cartItemUpdateSchema = z.object({
  quantity: z.number().int().min(0).max(99),
});

export const storeSchema = createSelectSchema(storesTable);
export type Store = z.infer<typeof storeSchema>;
