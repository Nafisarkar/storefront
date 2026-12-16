import {zValidator} from "@hono/zod-validator"
import { Hono } from "hono";
import { newStoreSchema, storesTable } from "../db/schema";
import { db } from "../db/db";
import { auth } from "../lib/auth";
const storeRouter = new Hono();
storeRouter.post("/register", zValidator("json", newStoreSchema), async (c) => {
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
})



export default storeRouter;
