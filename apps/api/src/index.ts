import { Hono } from 'hono'
import { auth } from './lib/auth';
import { cors } from 'hono/cors'
import storeRouter from './router/store.router';

const app = new Hono()

const routes = app.use(
  '/api/*',
  cors({
    origin: "http://localhost:5173",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS"],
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

export type AppType = typeof routes
export default app
