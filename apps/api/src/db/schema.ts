import { integer, pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import z from "zod";
import { user } from "./auth-schema";

export const storesTable = pgTable("stores", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  slug: varchar({ length: 255 }).notNull(),
  ownerId: text("owner_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});


export const newStoreSchema = createInsertSchema(storesTable, {
  name: z.string().min(2).max(255),
  slug: z.string().min(2).max(255),
}).omit({ ownerId: true });

export const storeSchema = createSelectSchema(storesTable);
export type Store = z.infer<typeof storeSchema>
