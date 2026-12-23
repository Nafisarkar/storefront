import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { client } from '../lib/api'
import { getThemeStyle } from '../lib/theme'
import { useCart } from '../hooks/useCart'
import StoreHeader from '../components/StoreHeader'
import StoreError from '../components/StoreError'
import ProductCard from '../components/ProductCard'

export const Route = createFileRoute('/$slug/')({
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
    return data
  },
  notFoundComponent: StoreNotFound,
  errorComponent: () => <StoreError />,
  component: RouteComponent,
})

function StoreNotFound() {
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

function RouteComponent() {
  const { store, categories, products } = Route.useLoaderData()
  const { cart } = useCart(store.slug)
  const [activeCategory, setActiveCategory] = useState<number | 'all'>('all')

  const categoryName = (categoryId: number | null) =>
    categories.find((category) => category.id === categoryId)?.name ?? null

  const visibleProducts =
    activeCategory === 'all'
      ? products
      : products.filter((product) => product.categoryId === activeCategory)

  const filters: Array<{ id: number | 'all'; name: string }> = [
    { id: 'all', name: 'All' },
    ...categories.map((category) => ({ id: category.id, name: category.name })),
  ]

  return (
    <div
      style={getThemeStyle(store.backgroundColor, store.accentColor)}
      className="min-h-screen bg-[var(--shop-bg)] text-[var(--shop-fg)]"
    >
      <main className="mx-auto w-full max-w-6xl px-6 py-6 sm:py-8">
        <StoreHeader store={store} itemCount={cart?.itemCount ?? 0} />

        {categories.length > 0 && (
          <section className="mt-3 flex flex-wrap gap-2">
            {filters.map((filter) => {
              const active = activeCategory === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveCategory(filter.id)}
                  aria-pressed={active}
                  className={`rounded-md px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--shop-accent)] text-[var(--shop-accent-fg)]'
                      : 'bg-[var(--shop-surface)] text-[var(--shop-muted)] hover:bg-[var(--shop-surface-hover)] hover:text-[var(--shop-fg)]'
                  }`}
                >
                  {filter.name}
                </button>
              )
            })}
          </section>
        )}

        <section className="mt-4">
          {visibleProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--shop-border)] px-6 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-md bg-[var(--shop-surface)] text-[var(--shop-subtle)]">
                <ShoppingBag size={20} strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm text-[var(--shop-fg)]">
                  {products.length === 0 ? 'No products yet' : 'No products in this category'}
                </p>
                <p className="mt-1 text-xs text-[var(--shop-muted)]">
                  {products.length === 0
                    ? 'Check back soon for new arrivals.'
                    : 'Try another category.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  slug={store.slug}
                  product={product}
                  categoryName={categoryName(product.categoryId)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
