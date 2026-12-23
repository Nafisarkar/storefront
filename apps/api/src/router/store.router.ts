import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { newStoreSchema, storesTable } from "../db/schema";
import { db } from "../db/db";
import { auth } from "../lib/auth";
import { and, desc, eq } from "drizzle-orm";
import { parseId } from "../lib/access";
import { isUniqueViolation } from "../lib/db-errors";

const publicStoreColumns = {
  id: storesTable.id,
  name: storesTable.name,
  slug: storesTable.slug,
  backgroundColor: storesTable.backgroundColor,
  accentColor: storesTable.accentColor,
};

const storeRouter = new Hono()
  .post(
    "/register",
    zValidator("json", newStoreSchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0]?.message ?? "Invalid input" }, 400);
      }
    }),
    async (c) => {
      const session = await auth.api.getSession({ headers: c.req.raw.headers });
      if (!session) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const data = c.req.valid("json");

      const [existing] = await db
        .select({ id: storesTable.id })
        .from(storesTable)
        .where(eq(storesTable.slug, data.slug))
        .limit(1);
      if (existing) {
        return c.json({ error: "A store with this slug already exists" }, 409);
      }

      try {
        const [store] = await db
          .insert(storesTable)
          .values({ ...data, ownerId: session.user.id })
          .returning(publicStoreColumns);
        return c.json(store, 201);
      } catch (error) {
        if (isUniqueViolation(error)) {
          return c.json({ error: "A store with this slug already exists" }, 409);
        }
        throw error;
      }
    },
  )
  .get("/", async (c) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const stores = await db
      .select(publicStoreColumns)
      .from(storesTable)
      .where(eq(storesTable.ownerId, session.user.id))
      .orderBy(desc(storesTable.id));
    return c.json(stores, 200);
  })
  .delete("/:id", async (c) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const id = parseId(c.req.param("id"));
    if (id === null) {
      return c.json({ error: "Invalid store id" }, 400);
    }
    const [removedStore] = await db
      .delete(storesTable)
      .where(and(eq(storesTable.id, id), eq(storesTable.ownerId, session.user.id)))
      .returning(publicStoreColumns);
    if (!removedStore) {
      return c.json({ error: "Store not found" }, 404);
    }
    return c.json(removedStore, 200);
  });

export default storeRouter;
