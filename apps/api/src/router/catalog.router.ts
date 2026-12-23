import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../db/db";
import {
  categoriesTable,
  categoryInputSchema,
  productInputSchema,
  productsTable,
  storesTable,
  themeInputSchema,
} from "../db/schema";
import { getOwnedStore, parseId } from "../lib/access";
import { isUniqueViolation } from "../lib/db-errors";
import {
  insertProductOptions,
  replaceProductOptions,
  validateProductOptions,
  withProductOptions,
} from "../lib/products";

async function categoryBelongsToStore(storeId: number, categoryId: number | null) {
  if (categoryId === null) return true;
  const [category] = await db
    .select({ id: categoriesTable.id })
    .from(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)))
    .limit(1);
  return Boolean(category);
}

/**
 * Owner-only catalog management, mounted under `/api/store`.
 * All routes verify the signed-in user owns the store.
 */
const catalogRouter = new Hono()
  .get("/:storeId/catalog", async (c) => {
    const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
    if ("error" in access) return c.json({ error: access.error }, access.status);

    const { store } = access;
    const [categories, rawProducts] = await Promise.all([
      db
        .select()
        .from(categoriesTable)
        .where(eq(categoriesTable.storeId, store.id))
        .orderBy(asc(categoriesTable.name), asc(categoriesTable.id)),
      db
        .select()
        .from(productsTable)
        .where(eq(productsTable.storeId, store.id))
        .orderBy(desc(productsTable.id)),
    ]);
    const products = await withProductOptions(rawProducts);

    return c.json({ store, categories, products }, 200);
  })
  .put(
    "/:storeId/theme",
    zValidator("json", themeInputSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
      if ("error" in access) return c.json({ error: access.error }, access.status);

      const { backgroundColor, accentColor } = c.req.valid("json");
      const [store] = await db
        .update(storesTable)
        .set({ backgroundColor, accentColor })
        .where(eq(storesTable.id, access.store.id))
        .returning({
          id: storesTable.id,
          name: storesTable.name,
          slug: storesTable.slug,
          backgroundColor: storesTable.backgroundColor,
          accentColor: storesTable.accentColor,
        });
      if (!store) {
        return c.json({ error: "Store not found" }, 404);
      }
      return c.json(store, 200);
    },
  )
  .post(
    "/:storeId/categories",
    zValidator("json", categoryInputSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
      if ("error" in access) return c.json({ error: access.error }, access.status);

      const { name } = c.req.valid("json");
      const [existing] = await db
        .select({ id: categoriesTable.id })
        .from(categoriesTable)
        .where(and(eq(categoriesTable.storeId, access.store.id), eq(categoriesTable.name, name)))
        .limit(1);
      if (existing) {
        return c.json({ error: "A category with this name already exists" }, 409);
      }

      try {
        const [category] = await db
          .insert(categoriesTable)
          .values({ storeId: access.store.id, name })
          .returning();
        return c.json(category, 201);
      } catch (error) {
        if (isUniqueViolation(error)) {
          return c.json({ error: "A category with this name already exists" }, 409);
        }
        throw error;
      }
    },
  )
  .delete("/:storeId/categories/:categoryId", async (c) => {
    const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
    if ("error" in access) return c.json({ error: access.error }, access.status);

    const categoryId = parseId(c.req.param("categoryId"));
    if (categoryId === null) {
      return c.json({ error: "Invalid category id" }, 400);
    }

    const [removed] = await db
      .delete(categoriesTable)
      .where(
        and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, access.store.id)),
      )
      .returning();
    if (!removed) {
      return c.json({ error: "Category not found" }, 404);
    }
    return c.json(removed, 200);
  })
  .post(
    "/:storeId/products",
    zValidator("json", productInputSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
      if ("error" in access) return c.json({ error: access.error }, access.status);

      const data = c.req.valid("json");
      const optionResult = validateProductOptions(data.options);
      if ("error" in optionResult) {
        return c.json({ error: optionResult.error }, 400);
      }
      if (!(await categoryBelongsToStore(access.store.id, data.categoryId))) {
        return c.json({ error: "Category not found" }, 400);
      }

      const [product] = await db
        .insert(productsTable)
        .values({
          storeId: access.store.id,
          name: data.name,
          description: data.description,
          priceCents: data.priceCents,
          image: data.image,
          categoryId: data.categoryId,
        })
        .returning();

      await insertProductOptions(product!.id, optionResult.options);
      const [created] = await withProductOptions([product!]);
      return c.json(created, 201);
    },
  )
  .put(
    "/:storeId/products/:productId",
    zValidator("json", productInputSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
      if ("error" in access) return c.json({ error: access.error }, access.status);

      const productId = parseId(c.req.param("productId"));
      if (productId === null) {
        return c.json({ error: "Invalid product id" }, 400);
      }

      const data = c.req.valid("json");
      const optionResult = validateProductOptions(data.options);
      if ("error" in optionResult) {
        return c.json({ error: optionResult.error }, 400);
      }
      if (!(await categoryBelongsToStore(access.store.id, data.categoryId))) {
        return c.json({ error: "Category not found" }, 400);
      }

      const [updated] = await db
        .update(productsTable)
        .set({
          name: data.name,
          description: data.description,
          priceCents: data.priceCents,
          image: data.image,
          categoryId: data.categoryId,
        })
        .where(
          and(eq(productsTable.id, productId), eq(productsTable.storeId, access.store.id)),
        )
        .returning();
      if (!updated) {
        return c.json({ error: "Product not found" }, 404);
      }

      await replaceProductOptions(productId, optionResult.options);
      const [result] = await withProductOptions([updated]);
      return c.json(result, 200);
    },
  )
  .delete("/:storeId/products/:productId", async (c) => {
    const access = await getOwnedStore(c.req.raw, c.req.param("storeId"));
    if ("error" in access) return c.json({ error: access.error }, access.status);

    const productId = parseId(c.req.param("productId"));
    if (productId === null) {
      return c.json({ error: "Invalid product id" }, 400);
    }

    const [removed] = await db
      .delete(productsTable)
      .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, access.store.id)))
      .returning();
    if (!removed) {
      return c.json({ error: "Product not found" }, 404);
    }
    return c.json(removed, 200);
  });

export default catalogRouter;
