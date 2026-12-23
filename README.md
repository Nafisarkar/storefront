# storefront

A Bun workspace with a Hono/Neon API (`apps/api`) and a React + Vite + TanStack Router frontend (`apps/web`).

## Setup

```bash
bun install
```

Copy `apps/api/.env.example` to `apps/api/.env` and fill in the values.

## Development

```bash
bun run dev       # run API and web together
bun run server    # API only (http://localhost:3000)
bun run client    # web only (http://localhost:5173)
```

## Checks

```bash
bun run build
bun run typecheck
bun run test          # API integration tests (uses DATABASE_URL, cleans up test users)
cd apps/web && bun run lint
```

## Main flows

- **Storefront:** `/$slug` shows a store's categories and product cards; clicking a card opens `/$slug/products/$productId`, where customers pick product options (size, color, etc.) and add to cart.
- **Cart:** guests get a cart stored via a browser token; each option combination is tracked as its own line.
- **Store settings:** `/dashboard/stores/$storeId` manages appearance (background/accent colors), categories, and products (including options) for a store you own.
- **Database schema:** `apps/api/src/db/schema.ts` (stores, categories, products, product_options, product_option_values, carts, cart_items).
