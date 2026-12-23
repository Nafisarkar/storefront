import { Link } from '@tanstack/react-router'

type StoreHeaderProps = {
  store: { name: string; slug: string }
  itemCount: number
}

export default function StoreHeader({ store, itemCount }: StoreHeaderProps) {
  const initial = store.name.trim().slice(0, 1).toUpperCase() || 'S'

  return (
    <section className="relative overflow-hidden rounded-lg bg-[var(--shop-surface)] px-6 py-8 sm:px-8 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-2/3 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(color-mix(in srgb, var(--shop-fg) 20%, transparent) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          maskImage: 'linear-gradient(to left, black 20%, transparent)',
          WebkitMaskImage: 'linear-gradient(to left, black 20%, transparent)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 h-56 w-56"
        style={{
          background: 'var(--shop-accent)',
          filter: 'blur(90px)',
          opacity: 0.18,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 right-4 select-none text-[8rem] font-semibold leading-none tracking-tighter text-[var(--shop-fg)] opacity-[0.05] sm:-bottom-10 sm:right-10 sm:text-[11rem]"
      >
        {initial}
      </span>

      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/$slug"
          params={{ slug: store.slug }}
          className="min-w-0 break-words text-3xl font-medium leading-tight tracking-tight text-[var(--shop-fg)] transition-opacity hover:opacity-80 sm:text-5xl"
        >
          {store.name}
        </Link>

        <Link
          to="/$slug/cart"
          params={{ slug: store.slug }}
          aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
          className="group inline-flex shrink-0 items-center gap-2 text-sm text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)]"
        >
          <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">
            /cart
          </span>
          <span className="tabular-nums font-medium text-[var(--shop-fg)]">{itemCount}</span>
        </Link>
      </div>
    </section>
  )
}
