import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router'
import StoreAppearance from '../../components/StoreAppearance'
import StoreCategories from '../../components/StoreCategories'
import StoreProducts from '../../components/StoreProducts'
import { client } from '../../lib/api'

export const Route = createFileRoute('/dashboard/stores/$storeId')({
  loader: async ({ params }) => {
    if (!/^\d+$/.test(params.storeId)) {
      throw notFound()
    }
    const res = await client.api.store[':storeId'].catalog.$get({
      param: { storeId: params.storeId },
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
  component: RouteComponent,
})

function StoreNotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="text-xl font-medium tracking-tight text-neutral-100">Store not found</h1>
      <p className="mt-1 text-xs text-neutral-500">
        This store does not exist or you do not have access to it.
      </p>
      <Link
        to="/dashboard/stores"
        className="mt-4 inline-block text-xs text-neutral-400 underline underline-offset-4 transition-colors hover:text-white"
      >
        Back to stores
      </Link>
    </div>
  )
}

function RouteComponent() {
  const router = useRouter()
  const { store, categories, products } = Route.useLoaderData()

  const refresh = async () => {
    await router.invalidate()
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-6 py-10">
      <header className="flex flex-row items-center justify-between ">
        <Link
          to="/dashboard/stores"
          className="text-neutral-500 transition-colors hover:text-neutral-200 text-xl"
        >
          Stores
        </Link>
        <div className="flex items-end justify-between gap-4">
          <Link
            to="/$slug"
            params={{ slug: store.slug }}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 text-xs text-neutral-400 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            Visit store
          </Link>
        </div>
      </header>

      <StoreAppearance
        storeId={store.id}
        storeName={store.name}
        backgroundColor={store.backgroundColor}
        accentColor={store.accentColor}
        onChanged={refresh}
      />

      <StoreCategories storeId={store.id} categories={categories} onChanged={refresh} />

      <StoreProducts
        storeId={store.id}
        categories={categories}
        products={products}
        onChanged={refresh}
      />
    </div>
  )
}
