import { createFileRoute, Link, notFound, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowLeft, Minus, Plus } from 'lucide-react'
import { client } from '../lib/api'
import { formatPrice } from '../lib/format'
import { getThemeStyle } from '../lib/theme'
import type { StoreProduct } from '../lib/store-types'
import { useCart, type CartSelection } from '../hooks/useCart'
import Button from '../components/Button'
import ProductImage from '../components/ProductImage'
import StoreError from '../components/StoreError'

type ProductPageData = {
  store: { name: string; slug: string; backgroundColor: string; accentColor: string }
  product: StoreProduct
  category: { id: number; name: string } | null
}

export const Route = createFileRoute('/$slug/products/$productId')({
  loader: async ({ params }) => {
    const res = await client.api.storefront[':slug'].products[':productId'].$get({
      param: { slug: params.slug, productId: params.productId },
    })
    if (!res.ok) {
      throw notFound()
    }
    const data = await res.json()
    if ('error' in data) {
      throw notFound()
    }
    return data
  },
  notFoundComponent: ProductNotFound,
  errorComponent: () => (
    <StoreError
      title="Could not load product"
      message="Something went wrong while loading this product."
    />
  ),
  component: RouteComponent,
})

function ProductNotFound() {
  const { slug } = Route.useParams()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-neutral-600">404</p>
      <h1 className="text-lg font-medium tracking-tight text-neutral-100">Product not found</h1>
      <p className="max-w-sm text-xs text-neutral-500">
        This product does not exist or may have been removed.
      </p>
      <Link
        to="/$slug"
        params={{ slug }}
        className="mt-2 text-xs text-neutral-400 underline underline-offset-4 transition-colors hover:text-white"
      >
        Back to store
      </Link>
    </div>
  )
}

function RouteComponent() {
  const { store, product, category } = Route.useLoaderData()
  return <ProductDetail key={product.id} store={store} product={product} category={category} />
}

function defaultSelections(options: StoreProduct['options']) {
  const selections: Record<number, number> = {}
  for (const option of options) {
    const first = option.values[0]
    if (first) selections[option.id] = first.id
  }
  return selections
}

function ProductDetail({ store, product, category }: ProductPageData) {
  const navigate = useNavigate()
  const { cart, error, addingId, addToCart } = useCart(store.slug)
  const [quantity, setQuantity] = useState(1)
  const [selections, setSelections] = useState<Record<number, number>>(() =>
    defaultSelections(product.options),
  )

  const allSelected = product.options.every((option) => {
    const valueId = selections[option.id]
    return valueId !== undefined && option.values.some((value) => value.id === valueId)
  })

  const handleAdd = async () => {
    if (!allSelected) return
    const chosen: CartSelection[] = []
    for (const option of product.options) {
      const valueId = selections[option.id]
      if (valueId === undefined) return
      chosen.push({ optionId: option.id, valueId })
    }
    const ok = await addToCart(product.id, quantity, chosen)
    if (ok) {
      setQuantity(1)
      await navigate({ to: '/$slug/cart', params: { slug: store.slug } })
    }
  }

  const adding = addingId === product.id

  return (
    <div
      style={getThemeStyle(store.backgroundColor, store.accentColor)}
      className="min-h-screen bg-[var(--shop-bg)] text-[var(--shop-fg)]"
    >
      <main className="mx-auto w-full max-w-6xl px-6 py-6 sm:py-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/$slug"
            params={{ slug: store.slug }}
            className="inline-flex min-w-0 items-center gap-2 text-xs text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)]"
          >
            <ArrowLeft size={14} className="shrink-0" />
            <span className="truncate">Back to {store.name}</span>
          </Link>

          <Link
            to="/$slug/cart"
            params={{ slug: store.slug }}
            aria-label={`Open cart, ${cart?.itemCount ?? 0} ${cart?.itemCount === 1 ? 'item' : 'items'}`}
            className="group inline-flex shrink-0 items-center gap-2 text-sm text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)]"
          >
            <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">
              /cart
            </span>
            <span className="tabular-nums font-medium text-[var(--shop-fg)]">
              {cart?.itemCount ?? 0}
            </span>
          </Link>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
          <ProductImage
            src={product.image}
            alt={product.name}
            className="aspect-square w-full rounded-lg border border-[var(--shop-border)]"
            imgClassName="transition-transform duration-500 hover:scale-[1.02]"
          />

          <div className="flex flex-col">
            {category && (
              <span className="w-fit rounded-md bg-[var(--shop-surface)] px-3 py-1 text-[11px] uppercase tracking-[0.15em] text-[var(--shop-muted)]">
                {category.name}
              </span>
            )}

            <h1 className="mt-4 text-3xl font-medium tracking-tight text-[var(--shop-fg)] sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-3 text-xl text-[var(--shop-fg)]">
              {formatPrice(product.priceCents)}
            </p>

            {product.description && (
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[var(--shop-muted)]">
                {product.description}
              </p>
            )}

            {product.options.length > 0 && (
              <div className="mt-7 space-y-5 border-t border-[var(--shop-border)] pt-6">
                {product.options.map((option) => (
                  <div key={option.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--shop-fg)]">
                        {option.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {option.values.map((value) => {
                        const selected = selections[option.id] === value.id
                        return (
                          <button
                            key={value.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setSelections((prev) => ({ ...prev, [option.id]: value.id }))
                            }
                            className={`rounded-md border px-4 py-2 text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'border-transparent bg-[var(--shop-accent)] text-[var(--shop-accent-fg)]'
                                : 'border-[var(--shop-border)] bg-[var(--shop-surface)] text-[var(--shop-muted)] hover:bg-[var(--shop-surface-hover)] hover:text-[var(--shop-fg)]'
                            }`}
                          >
                            {value.value}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 border-t border-[var(--shop-border)] pt-6 sm:flex-row sm:items-center">
              <div className="flex h-11 items-center justify-between rounded-md border border-[var(--shop-border)] px-2 sm:w-32">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1 || adding}
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  className="px-2 py-1 text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)] disabled:opacity-40 cursor-pointer"
                >
                  <Minus size={14} />
                </button>
                <span className="text-sm text-[var(--shop-fg)]">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= 99 || adding}
                  onClick={() => setQuantity((current) => Math.min(99, current + 1))}
                  className="px-2 py-1 text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)] disabled:opacity-40 cursor-pointer"
                >
                  <Plus size={14} />
                </button>
              </div>

              <Button
                variant="primary"
                className="h-11 flex-1 rounded-md border-transparent bg-[var(--shop-accent)] text-sm text-[var(--shop-accent-fg)] hover:border-transparent hover:bg-[var(--shop-accent)] hover:text-[var(--shop-accent-fg)] hover:brightness-110"
                disabled={adding || !allSelected}
                onClick={() => void handleAdd()}
              >
                {adding ? 'Adding...' : 'Add to cart'}
              </Button>
            </div>

            {error && (
              <p role="alert" className="mt-3 text-xs text-red-400">
                {error}
              </p>
            )}

            <p className="mt-5 text-[11px] text-[var(--shop-subtle)]">Sold by {store.name}</p>
          </div>
        </div>
      </main>
    </div>
  )
}
