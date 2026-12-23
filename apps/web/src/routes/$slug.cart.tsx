import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { client } from '../lib/api'
import { formatPrice } from '../lib/format'
import { getThemeStyle } from '../lib/theme'
import { useCart } from '../hooks/useCart'
import ProductImage from '../components/ProductImage'

export const Route = createFileRoute('/$slug/cart')({
  loader: async ({ params }) => {
    const res = await client.api.storefront[':slug'].$get({
      param: { slug: params.slug },
    })
    if (!res.ok) {
      throw notFound()
    }
    const data = await res.json()
    if ('error' in data) {
      throw notFound()
    }
    return { store: data.store }
  },
  notFoundComponent: CartNotFound,
  component: CartPage,
})

function CartNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-neutral-600">404</p>
      <h1 className="text-lg font-medium tracking-tight text-neutral-100">Store not found</h1>
      <p className="max-w-sm text-xs text-neutral-500">
        This storefront does not exist or may have been removed.
      </p>
      <Link
        to="/"
        className="mt-2 text-xs text-neutral-400 underline underline-offset-4 transition-colors hover:text-white"
      >
        Back to home
      </Link>
    </div>
  )
}

function CartPage() {
  const { store } = Route.useLoaderData()
  const { cart, error, pendingItemId, updateQuantity, removeItem } = useCart(store.slug)

  return (
    <div
      style={getThemeStyle(store.backgroundColor, store.accentColor)}
      className="min-h-screen bg-[var(--shop-bg)] text-[var(--shop-fg)]"
    >
      <main className="mx-auto w-full max-w-5xl px-6 py-6 sm:py-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/$slug"
            params={{ slug: store.slug }}
            className="inline-flex min-w-0 items-center gap-2 text-xs text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)]"
          >
            <ArrowLeft size={14} className="shrink-0" />
            <span className="truncate">Back to {store.name}</span>
          </Link>

          <span className="shrink-0 text-sm text-[var(--shop-muted)]">
            /cart{' '}
            <span className="ml-1 tabular-nums font-medium text-[var(--shop-fg)]">
              {cart?.itemCount ?? 0}
            </span>
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-medium tracking-tight text-[var(--shop-fg)] sm:text-3xl">
          Cart
        </h1>

        {error && (
          <p role="alert" className="mt-3 text-xs text-red-400">
            {error}
          </p>
        )}

        {!cart ? (
          <p className="mt-8 text-sm text-[var(--shop-muted)]">Loading cart...</p>
        ) : cart.items.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--shop-border)] px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-md bg-[var(--shop-surface)] text-[var(--shop-subtle)]">
              <ShoppingBag size={20} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm text-[var(--shop-fg)]">Your cart is empty</p>
              <p className="mt-1 text-xs text-[var(--shop-muted)]">
                Add something from the store to get started.
              </p>
            </div>
            <Link
              to="/$slug"
              params={{ slug: store.slug }}
              className="mt-1 text-xs text-[var(--shop-muted)] underline underline-offset-4 transition-colors hover:text-[var(--shop-fg)]"
            >
              Continue browsing
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_300px]">
            <section className="overflow-hidden rounded-lg border border-[var(--shop-border)] bg-[var(--shop-surface)]">
              <ul className="divide-y divide-[var(--shop-border)]">
                {cart.items.map((item) => {
                  const pending = pendingItemId === item.id
                  return (
                    <li key={item.id} className="flex gap-4 p-4">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 rounded-md border border-[var(--shop-border)]"
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[var(--shop-fg)]">
                            {item.name}
                          </p>
                          {item.selectedOptions.length > 0 && (
                            <p className="mt-1 text-xs text-[var(--shop-muted)]">
                              {item.selectedOptions
                                .map((option) => `${option.optionName}: ${option.value}`)
                                .join(' · ')}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-[var(--shop-subtle)]">
                            {formatPrice(item.priceCents)} each
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <div className="flex items-center rounded-md border border-[var(--shop-border)]">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              disabled={pending}
                              onClick={() => {
                                if (item.quantity <= 1) {
                                  removeItem(item.id)
                                } else {
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                              }}
                              className="px-2 py-1 text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)] disabled:opacity-50 cursor-pointer"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="min-w-6 text-center text-xs text-[var(--shop-fg)]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${item.name} quantity`}
                              disabled={pending || item.quantity >= 99}
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="px-2 py-1 text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)] disabled:opacity-50 cursor-pointer"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-[var(--shop-fg)]">
                              {formatPrice(item.priceCents * item.quantity)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              disabled={pending}
                              onClick={() => removeItem(item.id)}
                              className="text-[var(--shop-subtle)] transition-colors hover:text-red-400 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>

            <aside className="rounded-lg border border-[var(--shop-border)] bg-[var(--shop-surface)] p-5">
              <h2 className="text-xs uppercase tracking-[0.18em] text-[var(--shop-muted)]">
                Order summary
              </h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--shop-muted)]">Items</dt>
                  <dd className="tabular-nums text-[var(--shop-fg)]">{cart.itemCount}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--shop-border)] pt-3">
                  <dt className="font-medium text-[var(--shop-fg)]">Total</dt>
                  <dd className="text-base font-medium text-[var(--shop-fg)]">
                    {formatPrice(cart.totalCents)}
                  </dd>
                </div>
              </dl>
              <Link
                to="/$slug"
                params={{ slug: store.slug }}
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-md bg-[var(--shop-accent)] px-4 text-sm font-medium text-[var(--shop-accent-fg)] transition-opacity hover:opacity-85"
              >
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}
