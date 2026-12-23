import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { client, readErrorMessage } from '../lib/api'
import type { StoreCategory } from '../lib/store-types'
import Button from './Button'
import Input from './Input'

type StoreCategoriesProps = {
  storeId: number
  categories: StoreCategory[]
  onChanged: () => Promise<void> | void
}

export default function StoreCategories({ storeId, categories, onChanged }: StoreCategoriesProps) {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const addCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await client.api.store[':storeId'].categories.$post({
        param: { storeId: String(storeId) },
        json: { name: name.trim() },
      })
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Failed to add category'))
        return
      }
      setName('')
      await onChanged()
    } catch {
      setError('Could not connect to server')
    } finally {
      setSubmitting(false)
    }
  }

  const deleteCategory = async (category: StoreCategory) => {
    if (
      !window.confirm(
        `Delete "${category.name}"? Products in this category will become uncategorized.`,
      )
    ) {
      return
    }
    setError(null)
    setDeletingId(category.id)
    try {
      const res = await client.api.store[':storeId'].categories[':categoryId'].$delete({
        param: { storeId: String(storeId), categoryId: String(category.id) },
      })
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Failed to delete category'))
        return
      }
      await onChanged()
    } catch {
      setError('Could not connect to server')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xs uppercase tracking-wider text-neutral-500">Categories</h2>

      <form onSubmit={addCategory} className="flex gap-2">
        <Input
          type="text"
          placeholder="New category name"
          aria-label="New category name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={255}
          required
          disabled={submitting}
        />
        <Button
          type="submit"
          variant="secondary"
          className="shrink-0"
          disabled={submitting || name.trim().length === 0}
        >
          {submitting ? 'Adding...' : 'Add'}
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      {categories.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-800 px-4 py-5 text-center text-xs text-neutral-600">
          No categories yet.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-800 rounded border border-neutral-800">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-xs text-neutral-200">{category.name}</span>
              <Button
                variant="ghost"
                className="px-2 py-1 text-neutral-500 hover:bg-transparent hover:text-red-400"
                aria-label={`Delete ${category.name}`}
                disabled={deletingId === category.id}
                onClick={() => void deleteCategory(category)}
              >
                <Trash2 size={13} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
