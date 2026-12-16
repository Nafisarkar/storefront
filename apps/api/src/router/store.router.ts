import { zValidator } from "@hono/zod-validator"
import { Hono } from "hono";
import { newStoreSchema, storesTable } from "../db/schema";
import { db } from "../db/db";
import { auth } from "../lib/auth";


const storeRouter = new Hono().post("/register", zValidator("json", newStoreSchema, (result, c) => {
  if (!result.success) {
    return c.json({ error: result.error.issues[0]?.message ?? 'Invalid input' }, 400)
  }
}), async (c) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    return c.json({
      error: "Unauthorized"
    }, 401);
  }
  const data = c.req.valid("json");

  const [store] = await db.insert(storesTable).values({
    ...data,
    ownerId: session.user.id
  }).returning()
  return c.json(store, 201);
}).get('/', async (c) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  const stores = await db.query.storesTable.findMany()
  return c.json(stores, 200)
})

export default storeRouter;
