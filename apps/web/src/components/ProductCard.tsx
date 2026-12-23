import { Link } from '@tanstack/react-router'
import { formatPrice } from '../lib/format'
import type { StoreProduct } from '../lib/store-types'
import ProductImage from './ProductImage'

type ProductCardProps = {
  slug: string
  product: StoreProduct
  categoryName: string | null
}

export default function ProductCard({ slug, product, categoryName }: ProductCardProps) {
  return (
    <Link
      to="/$slug/products/$productId"
      params={{ slug, productId: String(product.id) }}
      className="group flex flex-col overflow-hidden rounded-lg border border-[var(--shop-border)] bg-[var(--shop-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--shop-surface-hover)]"
    >
      <ProductImage
        src={product.image}
        alt={product.name}
        className="aspect-square w-full border-b border-[var(--shop-border)]"
        imgClassName="transition-transform duration-500 group-hover:scale-105"
      />
      <div className="space-y-0.5 p-3">
        {categoryName && (
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-[var(--shop-subtle)]">
            {categoryName}
          </p>
        )}
        <h3 className="truncate text-sm font-medium text-[var(--shop-fg)]">{product.name}</h3>
        <p className="text-xs text-[var(--shop-muted)]">{formatPrice(product.priceCents)}</p>
      </div>
    </Link>
  )
}
