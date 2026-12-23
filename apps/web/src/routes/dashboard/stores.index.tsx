import { createFileRoute, Link } from '@tanstack/react-router'
import React, { useCallback, useEffect, useState } from 'react'
import Button from '../../components/Button'
import Input from '../../components/Input'
import { client, readErrorMessage } from '../../lib/api'
import type { InferResponseType } from 'hono'
import { Trash } from 'lucide-react'
import { slugify } from '../../lib/slug'

export const Route = createFileRoute('/dashboard/stores/')({
    component: RouteComponent,
})

// Automatically infers the success array item type from the Hono RPC endpoint
type Store = Extract<InferResponseType<typeof client.api.store.$get>, unknown[]>[number]

function RouteComponent() {
    const [name, setName] = useState('')
    const [slug, setSlug] = useState('')
    const [slugEdited, setSlugEdited] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [myStores, setMyStores] = useState<Store[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [deletingId, setDeletingId] = useState<number | null>(null)

    const loadStores = useCallback(async () => {
        try {
            const res = await client.api.store.$get()
            if (!res.ok) {
                setLoadError(await readErrorMessage(res, 'Failed to load stores'))
                setMyStores([])
                return
            }
            const data = await res.json()
            if (!Array.isArray(data)) {
                setLoadError('Failed to load stores')
                setMyStores([])
                return
            }
            setMyStores(data)
        } catch {
            setLoadError('Could not connect to server')
            setMyStores([])
        }
    }, [])

    useEffect(() => {
        void loadStores()
    }, [loadStores])

    const handleNameChange = (value: string) => {
        setName(value)
        if (!slugEdited) {
            setSlug(slugify(value))
        }
    }

    const handleSlugChange = (value: string) => {
        setSlugEdited(true)
        setSlug(slugify(value))
    }

    const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError(null)
        setSubmitting(true)

        try {
            const res = await client.api.store.register.$post({
                json: {
                    name: name.trim(),
                    slug: slug.trim(),
                },
            })

            if (!res.ok) {
                setError(await readErrorMessage(res, 'Failed to create store'))
                return
            }
            const store = await res.json()

            setMyStores((prev) => {
                const list = prev ?? []
                return list.some((item) => item.id === store.id) ? list : [store, ...list]
            })
            setName('')
            setSlug('')
            setSlugEdited(false)
        } catch {
            setError('Could not connect to server')
        } finally {
            setSubmitting(false)
        }
    }

    const removeStore = async (id: number) => {
        if (deletingId !== null) return
        if (!window.confirm('Delete this store? This action cannot be undone.')) return
        setLoadError(null)
        setDeletingId(id)
        try {
            const res = await client.api.store[':id'].$delete({
                param: {
                    id: String(id),
                },
            })
            if (!res.ok) {
                setLoadError(await readErrorMessage(res, 'Failed to delete store'))
                return
            }
            setMyStores((prev) => (prev ? prev.filter((store) => store.id !== id) : prev))
        } catch {
            setLoadError('Could not connect to server')
        } finally {
            setDeletingId(null)
        }
    }

    const canSubmit = !submitting && name.trim().length >= 2 && slug.trim().length >= 2

    return (
        <div className="mx-auto w-full max-w-6xl space-y-10 px-6 py-10">
            <header>
                <h1 className="text-xl font-medium tracking-tight text-neutral-100">Stores</h1>
                <p className="mt-1 text-xs text-neutral-500">
                    Create and manage your storefronts.
                </p>
            </header>

            <form onSubmit={handleSubmit} className="rounded border border-neutral-800">
                <div className="grid gap-4 p-5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <label htmlFor="store-name" className="block text-xs text-neutral-400">
                            Name
                        </label>
                        <Input
                            id="store-name"
                            type="text"
                            placeholder="Acme Supply Co."
                            value={name}
                            onChange={(e) => handleNameChange(e.target.value)}
                            minLength={2}
                            maxLength={255}
                            required
                            disabled={submitting}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="store-slug" className="block text-xs text-neutral-400">
                            Slug
                        </label>
                        <div className="flex items-center border border-neutral-800 bg-neutral-950 transition-colors focus-within:border-neutral-400">
                            <span className="pl-3 text-xs text-neutral-600">/</span>
                            <input
                                id="store-slug"
                                type="text"
                                placeholder="acme-supply-co"
                                value={slug}
                                onChange={(e) => handleSlugChange(e.target.value)}
                                minLength={2}
                                maxLength={255}
                                required
                                disabled={submitting}
                                className="w-full bg-transparent px-2 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none disabled:opacity-50"
                            />
                        </div>
                    </div>
                </div>

                {error && (
                    <div role="alert" className="border-t border-red-500/30 px-5 py-3 text-xs text-red-400">
                        {error}
                    </div>
                )}

                <div className="flex items-center justify-end border-t border-neutral-800 px-5 py-3">
                    <Button type="submit" variant="primary" disabled={!canSubmit}>
                        {submitting ? 'Creating...' : 'Create store'}
                    </Button>
                </div>
            </form>

            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs uppercase tracking-wider text-neutral-500">
                        Your stores
                    </h2>
                    <span className="text-xs text-neutral-600">
                        {myStores ? myStores.length : '...'}
                    </span>
                </div>

                {loadError && (
                    <div
                        role="alert"
                        className="flex items-center justify-between gap-3 rounded border border-red-500/30 px-4 py-3 text-xs text-red-400"
                    >
                        <span>{loadError}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setLoadError(null)
                                void loadStores()
                            }}
                            className="shrink-0 underline underline-offset-4 transition-colors hover:text-red-300 cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {myStores === null && (
                    <div className="rounded border border-neutral-800 px-4 py-6 text-center text-xs text-neutral-600">
                        Loading...
                    </div>
                )}

                {myStores !== null && myStores.length === 0 && !loadError && (
                    <div className="rounded border border-dashed border-neutral-800 px-4 py-10 text-center text-xs text-neutral-500">
                        No stores yet. Create one above.
                    </div>
                )}

                {myStores && myStores.length > 0 && (
                    <ul className="divide-y divide-neutral-800 rounded border border-neutral-800">
                        {myStores.map((store) => (
                            <li
                                key={store.id}
                                className="flex items-center justify-between gap-4 px-5 py-3.5"
                            >
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium text-neutral-100">
                                        {store.name}
                                    </div>
                                    <div className="truncate text-xs text-neutral-500">
                                        /{store.slug}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-3">
                                    <Link
                                        to="/dashboard/stores/$storeId"
                                        params={{ storeId: String(store.id) }}
                                        className="text-xs text-neutral-200 underline-offset-4 transition-colors hover:underline"
                                    >
                                        Manage
                                    </Link>
                                    <Link
                                        to="/$slug"
                                        params={{ slug: store.slug }}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs text-neutral-400 underline-offset-4 transition-colors hover:text-white hover:underline"
                                    >
                                        Visit
                                    </Link>
                                    <Button
                                        variant="ghost"
                                        className="px-2 py-1.5 text-neutral-500 hover:bg-transparent hover:text-red-400"
                                        aria-label={`Delete ${store.name}`}
                                        disabled={deletingId === store.id}
                                        onClick={() => void removeStore(store.id)}
                                    >
                                        <Trash size={13} />
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    )
}
