import { and, eq, sql } from "drizzle-orm";
import { db } from "../db/db";
import {
  cartItemsTable,
  cartsTable,
  productsTable,
  type SelectedOption,
} from "../db/schema";

export const CART_TOKEN_HEADER = "x-cart-token";

export type CartItem = {
  id: number;
  productId: number;
  name: string;
  priceCents: number;
  image: string | null;
  quantity: number;
  selectedOptions: SelectedOption[];
};

export type CartSummary = {
  items: CartItem[];
  itemCount: number;
  totalCents: number;
};

export function parseCartToken(request: Request): string | null {
  const token = request.headers.get(CART_TOKEN_HEADER)?.trim();
  if (!token || token.length < 8 || token.length > 128) return null;
  return token;
}

export function emptyCart(): CartSummary {
  return { items: [], itemCount: 0, totalCents: 0 };
}

async function findCart(storeId: number, token: string) {
  return db.query.cartsTable.findFirst({
    where: and(eq(cartsTable.storeId, storeId), eq(cartsTable.token, token)),
  });
}

export async function findOrCreateCart(storeId: number, token: string) {
  const existing = await findCart(storeId, token);
  if (existing) return existing;

  const [created] = await db
    .insert(cartsTable)
    .values({ storeId, token })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  // Another request created the cart concurrently.
  const concurrent = await findCart(storeId, token);
  if (!concurrent) throw new Error("Could not create cart");
  return concurrent;
}

export async function getCartSummary(storeId: number, token: string | null): Promise<CartSummary> {
  if (!token) return emptyCart();

  const cart = await findCart(storeId, token);
  if (!cart) return emptyCart();

  const items = await db
    .select({
      id: cartItemsTable.id,
      productId: cartItemsTable.productId,
      name: productsTable.name,
      priceCents: productsTable.priceCents,
      image: productsTable.image,
      quantity: cartItemsTable.quantity,
      selectedOptions: cartItemsTable.selectedOptions,
    })
    .from(cartItemsTable)
    .innerJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.cartId, cart.id))
    .orderBy(cartItemsTable.id);

  let itemCount = 0;
  let totalCents = 0;
  for (const item of items) {
    itemCount += item.quantity;
    totalCents += item.quantity * item.priceCents;
  }

  return { items, itemCount, totalCents };
}

/** Adds quantity to a product variant in the cart, creating the cart if needed. */
export async function addCartItem(
  storeId: number,
  token: string,
  productId: number,
  quantity: number,
  variantKey: string,
  selectedOptions: SelectedOption[],
) {
  const cart = await findOrCreateCart(storeId, token);

  await db
    .insert(cartItemsTable)
    .values({
      cartId: cart.id,
      productId,
      quantity,
      variantKey,
      selectedOptions,
    })
    .onConflictDoUpdate({
      target: [
        cartItemsTable.cartId,
        cartItemsTable.productId,
        cartItemsTable.variantKey,
      ],
      set: { quantity: sql`least(${cartItemsTable.quantity} + ${quantity}, 99)` },
    });

  return getCartSummary(storeId, token);
}

export async function setCartItemQuantity(
  storeId: number,
  token: string,
  itemId: number,
  quantity: number,
) {
  const cart = await findCart(storeId, token);
  if (!cart) return emptyCart();

  if (quantity <= 0) {
    await db
      .delete(cartItemsTable)
      .where(and(eq(cartItemsTable.id, itemId), eq(cartItemsTable.cartId, cart.id)));
  } else {
    await db
      .update(cartItemsTable)
      .set({ quantity })
      .where(and(eq(cartItemsTable.id, itemId), eq(cartItemsTable.cartId, cart.id)));
  }

  return getCartSummary(storeId, token);
}

export async function removeCartItem(storeId: number, token: string, itemId: number) {
  const cart = await findCart(storeId, token);
  if (!cart) return emptyCart();

  await db
    .delete(cartItemsTable)
    .where(and(eq(cartItemsTable.id, itemId), eq(cartItemsTable.cartId, cart.id)));

  return getCartSummary(storeId, token);
}
