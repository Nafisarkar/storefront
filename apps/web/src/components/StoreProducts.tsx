import { useRef, useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { client, readErrorMessage } from '../lib/api'
import { formatPrice, parsePriceToCents } from '../lib/format'
import type { StoreCategory, StoreProduct } from '../lib/store-types'
import Button from './Button'
import Input from './Input'
import ProductOptionsField from './ProductOptionsField'
import {
  createOptionDraft,
  parseOptionDrafts,
  type OptionDraft,
} from '../lib/product-options'

type StoreProductsProps = {
  storeId: number
  categories: StoreCategory[]
  products: StoreProduct[]
  onChanged: () => Promise<void> | void
}

function createEmptyForm() {
  return {
    name: '',
    price: '',
    categoryId: '',
    description: '',
    image: '',
    options: [] as OptionDraft[],
  }
}

export default function StoreProducts({
  storeId,
  categories,
  products,
  onChanged,
}: StoreProductsProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [form, setForm] = useState(createEmptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const updateField = (
    field: 'name' | 'price' | 'categoryId' | 'description' | 'image',
    value: string,
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const resetForm = () => {
    setForm(createEmptyForm())
    setEditingId(null)
  }

  const startEdit = (product: StoreProduct) => {
    setError(null)
    setEditingId(product.id)
    setForm({
      name: product.name,
      price: (product.priceCents / 100).toFixed(2),
      categoryId: product.categoryId === null ? '' : String(product.categoryId),
      description: product.description ?? '',
      image: product.image ?? '',
      options: product.options.map((option) =>
        createOptionDraft(
          option.name,
          option.values.map((value) => value.value).join(', '),
        ),
      ),
    })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const priceCents = parsePriceToCents(form.price)
    if (priceCents === null) {
      setError('Enter a valid price (for example 19.99)')
      return
    }

    const optionResult = parseOptionDrafts(form.options)
    if ('error' in optionResult) {
      setError(optionResult.error)
      return
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      priceCents,
      image: form.image.trim() || null,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      options: optionResult.options,
    }

    setSubmitting(true)
    try {
      const res =
        editingId === null
          ? await client.api.store[':storeId'].products.$post({
              param: { storeId: String(storeId) },
              json: payload,
            })
          : await client.api.store[':storeId'].products[':productId'].$put({
              param: { storeId: String(storeId), productId: String(editingId) },
              json: payload,
            })

      if (!res.ok) {
        setError(await readErrorMessage(res, 'Failed to save product'))
        return
      }
      resetForm()
      await onChanged()
    } catch {
      setError('Could not connect to server')
    } finally {
      setSubmitting(false)
    }
  }

  const deleteProduct = async (product: StoreProduct) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    setError(null)
    setDeletingId(product.id)
    try {
      const res = await client.api.store[':storeId'].products[':productId'].$delete({
        param: { storeId: String(storeId), productId: String(product.id) },
      })
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Failed to delete product'))
        return
      }
      if (editingId === product.id) resetForm()
      await onChanged()
    } catch {
      setError('Could not connect to server')
    } finally {
      setDeletingId(null)
    }
  }

  const categoryName = (categoryId: number | null) =>
    categories.find((category) => category.id === categoryId)?.name ?? 'Uncategorized'

  return (
    <section className="space-y-6">
      <h2 className="text-xs uppercase tracking-wider text-neutral-500">Products</h2>

      <form ref={formRef} onSubmit={handleSubmit} className="rounded border border-neutral-800">
        <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-3">
          <span className="text-xs text-neutral-400">
            {editingId === null ? 'Add product' : 'Edit product'}
          </span>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-neutral-500 transition-colors hover:text-neutral-200 cursor-pointer"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="product-name" className="block text-xs text-neutral-400">
              Name
            </label>
            <Input
              id="product-name"
              type="text"
              placeholder="Product name"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              maxLength={255}
              required
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="product-price" className="block text-xs text-neutral-400">
              Price (USD)
            </label>
            <Input
              id="product-price"
              type="number"
              placeholder="19.99"
              value={form.price}
              onChange={(e) => updateField('price', e.target.value)}
              min="0"
              step="0.01"
              required
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="product-category" className="block text-xs text-neutral-400">
              Category
            </label>
            <select
              id="product-category"
              value={form.categoryId}
              onChange={(e) => updateField('categoryId', e.target.value)}
              disabled={submitting}
              className="w-full border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 transition-colors focus:border-neutral-400 focus:outline-none disabled:opacity-50"
            >
              <option value="">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="product-image" className="block text-xs text-neutral-400">
              Image URL <span className="text-neutral-600">(optional)</span>
            </label>
            <Input
              id="product-image"
              type="url"
              placeholder="https://example.com/image.png"
              value={form.image}
              onChange={(e) => updateField('image', e.target.value)}
              maxLength={2048}
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="product-description" className="block text-xs text-neutral-400">
              Description <span className="text-neutral-600">(optional)</span>
            </label>
            <textarea
              id="product-description"
              placeholder="Short description"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              maxLength={2000}
              rows={3}
              disabled={submitting}
              className="w-full resize-y border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 transition-colors focus:border-neutral-400 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="sm:col-span-2">
            <ProductOptionsField
              options={form.options}
              disabled={submitting}
              onChange={(options) => setForm((prev) => ({ ...prev, options }))}
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="border-t border-red-500/30 px-4 py-3 text-xs text-red-400">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end border-t border-neutral-800 px-4 py-3">
          <Button
            type="submit"
            variant="primary"
            disabled={submitting || form.name.trim().length === 0 || form.price.trim().length === 0}
          >
            {submitting ? 'Saving...' : editingId === null ? 'Add product' : 'Save changes'}
          </Button>
        </div>
      </form>

      {products.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-800 px-4 py-8 text-center text-xs text-neutral-600">
          No products yet. Add your first product above.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-800 rounded border border-neutral-800">
          {products.map((product) => (
            <li key={product.id} className="flex items-start gap-3 px-4 py-3">
              {product.image ? (
                <img
                  src={product.image}
                  alt=""
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded border border-neutral-800 object-cover"
                />
              ) : (
                <div className="h-12 w-12 shrink-0 rounded border border-neutral-800 bg-neutral-900" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm text-neutral-100">{product.name}</div>
                    <div className="mt-0.5 text-[11px] text-neutral-600">
                      {categoryName(product.categoryId)}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-neutral-200">
                    {formatPrice(product.priceCents)}
                  </span>
                </div>
                {product.options.length > 0 && (
                  <p className="mt-1 text-[11px] text-neutral-500">
                    {product.options.map((option) => option.name).join(' · ')}
                  </p>
                )}
                {product.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                    {product.description}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  className="px-2 py-1.5"
                  aria-label={`Edit ${product.name}`}
                  disabled={submitting}
                  onClick={() => startEdit(product)}
                >
                  <Pencil size={13} />
                </Button>
                <Button
                  variant="ghost"
                  className="px-2 py-1.5 text-neutral-500 hover:bg-transparent hover:text-red-400"
                  aria-label={`Delete ${product.name}`}
                  disabled={deletingId === product.id}
                  onClick={() => void deleteProduct(product)}
                >
                  <Trash2 size={13} />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
