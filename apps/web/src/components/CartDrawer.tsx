import { useEffect } from 'react'
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import type { Cart } from '../hooks/useCart'
import { formatPrice } from '../lib/format'
import ProductImage from './ProductImage'

type CartDrawerProps = {
  open: boolean
  onClose: () => void
  cart: Cart | null
  error: string | null
  pendingItemId: number | null
  onUpdateQuantity: (itemId: number, quantity: number) => void
  onRemove: (itemId: number) => void
}

export default function CartDrawer({
  open,
  onClose,
  cart,
  error,
  pendingItemId,
  onUpdateQuantity,
  onRemove,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative flex h-full w-full max-w-sm flex-col border-l border-[var(--shop-border)] bg-[var(--shop-bg)] text-[var(--shop-fg)] shadow-2xl"
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--shop-border)] px-5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-[var(--shop-fg)]">Cart</h2>
            {cart && cart.itemCount > 0 && (
              <span className="text-xs text-[var(--shop-muted)]">
                {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close cart"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--shop-muted)] transition-colors hover:bg-[var(--shop-surface)] hover:text-[var(--shop-fg)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <div role="alert" className="border-b border-red-500/30 px-5 py-3 text-xs text-red-400">
            {error}
          </div>
        )}

        {!cart ? (
          <div className="flex flex-1 items-center justify-center text-xs text-[var(--shop-subtle)]">
            Loading cart...
          </div>
        ) : cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-md border border-[var(--shop-border)] bg-[var(--shop-surface)] text-[var(--shop-subtle)]">
              <ShoppingBag size={20} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm text-[var(--shop-fg)]">Your cart is empty</p>
              <p className="mt-1 text-xs text-[var(--shop-muted)]">
                Add something from the store to get started.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 text-xs text-[var(--shop-muted)] underline underline-offset-4 transition-colors hover:text-[var(--shop-fg)] cursor-pointer"
            >
              Continue browsing
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              <ul className="divide-y divide-[var(--shop-border)]">
                {cart.items.map((item) => {
                  const pending = pendingItemId === item.id
                  return (
                    <li key={item.id} className="flex gap-3 px-5 py-4">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        className="h-16 w-16 shrink-0 rounded-lg border border-[var(--shop-border)]"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[var(--shop-fg)]">
                              {item.name}
                            </p>
                            {item.selectedOptions.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-[var(--shop-muted)]">
                                {item.selectedOptions
                                  .map((option) => `${option.optionName}: ${option.value}`)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            disabled={pending}
                            onClick={() => onRemove(item.id)}
                            className="shrink-0 text-[var(--shop-subtle)] transition-colors hover:text-red-400 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center rounded-md border border-[var(--shop-border)]">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              disabled={pending}
                              onClick={() => {
                                if (item.quantity <= 1) {
                                  onRemove(item.id)
                                } else {
                                  onUpdateQuantity(item.id, item.quantity - 1)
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
                              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                              className="px-2 py-1 text-[var(--shop-muted)] transition-colors hover:text-[var(--shop-fg)] disabled:opacity-50 cursor-pointer"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <span className="text-xs text-[var(--shop-fg)]">
                            {formatPrice(item.priceCents * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="border-t border-[var(--shop-border)] px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--shop-muted)]">Total</span>
                <span className="text-base font-medium text-[var(--shop-fg)]">
                  {formatPrice(cart.totalCents)}
                </span>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
