import { Hono } from 'hono'
import { auth } from './lib/auth';
import { cors } from 'hono/cors'
import storeRouter from './router/store.router';
import catalogRouter from './router/catalog.router';
import storefrontRouter from './router/storefront.router';

const app = new Hono()

const allowedOrigins = (process.env.WEB_URL ?? process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

const routes = app.use(
  '/api/*',
  cors({
    origin: (origin) => (allowedOrigins.includes(origin) ? origin : allowedOrigins[0]!),
    allowHeaders: ["Content-Type", "Authorization", "X-Cart-Token"],
    allowMethods: ["POST", "GET", "OPTIONS", "DELETE", "PUT", "PATCH"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  }),
)
  .on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .get('/api/', (c) => {
    return c.json({
      status: "SERVER OK"
    })
  })
  .route("/api/store", storeRouter)
  .route("/api/store", catalogRouter)
  .route("/api/storefront", storefrontRouter)
  .notFound((c) => c.json({ error: "Not found" }, 404))
  .onError((error, c) => {
    console.error(error)
    return c.json({ error: "Internal server error" }, 500)
  })

export type AppType = typeof routes
export default app
