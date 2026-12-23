import { and, eq } from "drizzle-orm";
import { db } from "../db/db";
import { auth } from "./auth";
import { storesTable } from "../db/schema";

export function parseId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function fail(error: string, status: 400 | 401 | 404) {
  return { error, status } as const;
}

/**
 * Verifies the request is authenticated and that the current user owns the
 * store identified by `rawStoreId`. Returns either `{ store }` or an error.
 */
export async function getOwnedStore(request: Request, rawStoreId: string | undefined) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return fail("Unauthorized", 401);

  const storeId = parseId(rawStoreId);
  if (storeId === null) return fail("Invalid store id", 400);

  const [store] = await db
    .select({
      id: storesTable.id,
      name: storesTable.name,
      slug: storesTable.slug,
      backgroundColor: storesTable.backgroundColor,
      accentColor: storesTable.accentColor,
    })
    .from(storesTable)
    .where(and(eq(storesTable.id, storeId), eq(storesTable.ownerId, session.user.id)))
    .limit(1);

  if (!store) return fail("Store not found", 404);

  return { store } as const;
}

export async function getStoreBySlug(slug: string) {
  const [store] = await db
    .select({
      id: storesTable.id,
      name: storesTable.name,
      slug: storesTable.slug,
      backgroundColor: storesTable.backgroundColor,
      accentColor: storesTable.accentColor,
    })
    .from(storesTable)
    .where(eq(storesTable.slug, slug))
    .limit(1);

  return store ?? null;
}
