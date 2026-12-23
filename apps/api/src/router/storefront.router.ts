import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../db/db";
import {
  cartItemAddSchema,
  cartItemUpdateSchema,
  categoriesTable,
  productsTable,
  type SelectedOption,
} from "../db/schema";
import { getStoreBySlug, parseId } from "../lib/access";
import {
  addCartItem,
  getCartSummary,
  parseCartToken,
  removeCartItem,
  setCartItemQuantity,
} from "../lib/cart";
import { getProductOptionsMap, withProductOptions } from "../lib/products";

/**
 * Public storefront + guest cart, mounted under `/api/storefront`.
 * Guests identify their cart with the `X-Cart-Token` header.
 */
const storefrontRouter = new Hono()
  .get("/:slug/cart", async (c) => {
    const store = await getStoreBySlug(c.req.param("slug"));
    if (!store) return c.json({ error: "Store not found" }, 404);

    const cart = await getCartSummary(store.id, parseCartToken(c.req.raw));
    return c.json(cart, 200);
  })
  .post(
    "/:slug/cart/items",
    zValidator("json", cartItemAddSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const store = await getStoreBySlug(c.req.param("slug"));
      if (!store) return c.json({ error: "Store not found" }, 404);

      const token = parseCartToken(c.req.raw);
      if (!token) {
        return c.json({ error: "Missing or invalid cart token" }, 400);
      }

      const { productId, quantity, selections } = c.req.valid("json");
      const [product] = await db
        .select({ id: productsTable.id })
        .from(productsTable)
        .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, store.id)))
        .limit(1);
      if (!product) {
        return c.json({ error: "Product not found" }, 404);
      }

      // Validate the selected option values against the product's current options.
      const options = (await getProductOptionsMap([product.id])).get(product.id) ?? [];
      const selectionByOption = new Map<number, number>();
      for (const selection of selections) {
        if (selectionByOption.has(selection.optionId)) {
          return c.json({ error: "Duplicate option selection" }, 400);
        }
        selectionByOption.set(selection.optionId, selection.valueId);
      }

      const optionIds = new Set(options.map((option) => option.id));
      for (const optionId of selectionByOption.keys()) {
        if (!optionIds.has(optionId)) {
          return c.json({ error: "Invalid option selection" }, 400);
        }
      }

      const selectedOptions: SelectedOption[] = [];
      for (const option of options) {
        const valueId = selectionByOption.get(option.id);
        const value = option.values.find((candidate) => candidate.id === valueId);
        if (!value) {
          return c.json({ error: `Please select a value for ${option.name}` }, 400);
        }
        selectedOptions.push({ optionName: option.name, value: value.value });
      }

      const variantKey = options
        .slice()
        .sort((a, b) => a.id - b.id)
        .map((option) => `${option.id}:${selectionByOption.get(option.id)}`)
        .join(",");

      const cart = await addCartItem(
        store.id,
        token,
        productId,
        quantity,
        variantKey,
        selectedOptions,
      );
      return c.json(cart, 200);
    },
  )
  .patch(
    "/:slug/cart/items/:itemId",
    zValidator("json", cartItemUpdateSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const store = await getStoreBySlug(c.req.param("slug"));
      if (!store) return c.json({ error: "Store not found" }, 404);

      const token = parseCartToken(c.req.raw);
      if (!token) {
        return c.json({ error: "Missing or invalid cart token" }, 400);
      }

      const itemId = parseId(c.req.param("itemId"));
      if (itemId === null) {
        return c.json({ error: "Invalid cart item id" }, 400);
      }

      const { quantity } = c.req.valid("json");
      const cart = await setCartItemQuantity(store.id, token, itemId, quantity);
      return c.json(cart, 200);
    },
  )
  .delete("/:slug/cart/items/:itemId", async (c) => {
    const store = await getStoreBySlug(c.req.param("slug"));
    if (!store) return c.json({ error: "Store not found" }, 404);

    const token = parseCartToken(c.req.raw);
    if (!token) {
      return c.json({ error: "Missing or invalid cart token" }, 400);
    }

    const itemId = parseId(c.req.param("itemId"));
    if (itemId === null) {
      return c.json({ error: "Invalid cart item id" }, 400);
    }

    const cart = await removeCartItem(store.id, token, itemId);
    return c.json(cart, 200);
  })
  .get("/:slug/products/:productId", async (c) => {
    const store = await getStoreBySlug(c.req.param("slug"));
    if (!store) return c.json({ error: "Store not found" }, 404);

    const productId = parseId(c.req.param("productId"));
    if (productId === null) {
      return c.json({ error: "Invalid product id" }, 400);
    }

    const [product] = await db
      .select()
      .from(productsTable)
      .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, store.id)))
      .limit(1);
    if (!product) {
      return c.json({ error: "Product not found" }, 404);
    }

    let category = null;
    if (product.categoryId !== null) {
      const [row] = await db
        .select({ id: categoriesTable.id, name: categoriesTable.name })
        .from(categoriesTable)
        .where(eq(categoriesTable.id, product.categoryId))
        .limit(1);
      category = row ?? null;
    }

    const [productWithOptions] = await withProductOptions([product]);
    return c.json({ store, product: productWithOptions, category }, 200);
  })
  .get("/:slug", async (c) => {
    const store = await getStoreBySlug(c.req.param("slug"));
    if (!store) return c.json({ error: "Store not found" }, 404);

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
  });

export default storefrontRouter;
