import { createFileRoute, useRouter } from '@tanstack/react-router'
import React, { useEffect, useState } from 'react'
import Button from '../../components/Button'
import { client } from '../../lib/api'
import type { InferResponseType } from 'hono'

export const Route = createFileRoute('/dashboard/stores')({
    component: RouteComponent,
})

function slugify(value: string) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
}
// Automatically infers the 200 OK array item type from your Hono RPC endpoint
type Store = Extract<InferResponseType<typeof client.api.store.$get>, unknown[]>[number]

function RouteComponent() {
    const router = useRouter()
    const [name, setName] = useState('')
    const [slug, setSlug] = useState('')
    const [slugEdited, setSlugEdited] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [myStores, setMyStores] = useState<Store[] | null>(null)
    const [createdStore, setCreatedStore] = useState<{ id: number; name: string; slug: string } | null>(null)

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
        setCreatedStore(null)
        setSubmitting(true)

        try {
            const res = await client.api.store.register.$post({
                json: {
                    name,
                    slug
                }
            })

            if (!res.ok) {
                const errData = await res.json()
                setError(errData.error ?? 'Failed to create store')
                return
            }
            const store = await res.json()

            setCreatedStore(store)
            setName('')
            setSlug('')
            setSlugEdited(false)
            router.invalidate()
        } catch {
            setError('Could not connect to server')
        } finally {
            setSubmitting(false)
        }
    }

    useEffect(() => {
        const getMyStores = async () => {
            const res = await client.api.store.$get()
            const data = await res.json()
            if (!res.ok || 'error' in data) {
                return
            }
            setMyStores(data)
        }
        getMyStores()
    }, [submitting])

    return (
        <div className="flex flex-col items-center min-h-full">
            <div className=" w-full flex-1">
                {/* Page Header */}
                <div className="px-6 py-5 border-b border-neutral-800">
                    <h1 className="text-lg font-medium tracking-tight">Create Store</h1>
                    <p className="text-xs text-neutral-400 mt-1">
                        Set up a new storefront linked to your account.
                    </p>
                </div>

                {/* Form Section */}
                <form onSubmit={handleSubmit}>
                    <section className="px-6 py-5 border-b border-neutral-800 space-y-5">
                        <h2 className="text-xs uppercase tracking-wider text-neutral-400">
                            Store Details
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 border border-neutral-800 divide-y md:divide-y-0 md:divide-x divide-neutral-800">
                            {/* Store Name */}
                            <div className="p-4 space-y-2">
                                <label htmlFor="store-name" className="block text-xs text-neutral-400">
                                    Store Name
                                </label>
                                <input
                                    id="store-name"
                                    type="text"
                                    placeholder="Acme Supply Co."
                                    value={name}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    minLength={2}
                                    maxLength={255}
                                    required
                                    className="w-full border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
                                />
                                <p className="text-[11px] text-neutral-500">
                                    Public display name shown to customers.
                                </p>
                            </div>

                            {/* Store Slug */}
                            <div className="p-4 space-y-2">
                                <label htmlFor="store-slug" className="block text-xs text-neutral-400">
                                    Store Slug
                                </label>
                                <div className="flex border border-neutral-700 bg-neutral-800 focus-within:border-white">
                                    <span className="px-3 py-2 text-xs text-neutral-400 border-r border-neutral-700 select-none flex items-center">
                                        /store/
                                    </span>
                                    <input
                                        id="store-slug"
                                        type="text"
                                        placeholder="acme-supply-co"
                                        value={slug}
                                        onChange={(e) => handleSlugChange(e.target.value)}
                                        minLength={2}
                                        maxLength={255}
                                        required
                                        className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none"
                                    />
                                </div>
                                <p className="text-[11px] text-neutral-500">
                                    Unique URL identifier. Lowercase letters, numbers, and hyphens only.
                                </p>
                            </div>
                        </div>

                        {/* Live URL Preview Bar */}
                        <div className="flex items-center justify-between border border-neutral-800 bg-neutral-950/60 px-4 py-3 text-xs">
                            <span className="text-neutral-400">Endpoint Preview</span>
                            <span className="text-white">
                                http://localhost:5173/store/
                                <span className="text-neutral-300">{slug || 'your-store'}</span>
                            </span>
                        </div>

                        {/* Feedback States */}
                        {error && (
                            <div className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-400">
                                {error}
                            </div>
                        )}

                        {createdStore && (
                            <div className="border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-400 flex items-center justify-between">
                                <span>
                                    Created <strong>{createdStore.name}</strong> (/store/{createdStore.slug})
                                </span>
                                <span className="text-neutral-400">ID #{createdStore.id}</span>
                            </div>
                        )}
                    </section>

                    {/* Action Footer */}
                    <div className="px-6 py-4 flex items-center justify-end gap-3 border-b border-neutral-800">
                        <Button
                            type="button"
                            disabled={submitting || (!name && !slug)}
                            onClick={() => {
                                setName('')
                                setSlug('')
                                setSlugEdited(false)
                                setError(null)
                            }}
                        >
                            Reset
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={submitting || name.trim().length < 2 || slug.length < 2}
                        >
                            {submitting ? 'Creating...' : 'Create Store'}
                        </Button>
                    </div>

                    {/* Your Stores Section */}
                    <section className="px-6 py-5 border-t border-neutral-800">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xs uppercase tracking-wider text-neutral-400">
                                Your Stores
                            </h2>
                            <span className="text-xs text-neutral-500">
                                {myStores ? `${myStores.length} ${myStores.length === 1 ? 'store' : 'stores'}` : 'Loading...'}
                            </span>
                        </div>

                        {/* Loading State */}
                        {myStores === null && (
                            <div className="border border-neutral-800 px-4 py-6 text-xs text-neutral-500 text-center">
                                Fetching stores...
                            </div>
                        )}

                        {/* Empty State */}
                        {myStores !== null && myStores.length === 0 && (
                            <div className="border border-dashed border-neutral-800 px-4 py-8 text-center space-y-1">
                                <p className="text-xs text-neutral-300">No stores created yet</p>
                                <p className="text-[11px] text-neutral-500">
                                    Create your first storefront above to get started.
                                </p>
                            </div>
                        )}

                        {/* Store List Grid */}
                        {myStores && myStores.length > 0 && (
                            <div className="border border-neutral-800 divide-y divide-neutral-800">
                                {myStores.map((store) => (
                                    <div
                                        key={store.id}
                                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-neutral-800/50 transition-colors"
                                    >
                                        {/* Left: Store Name & Slug */}
                                        <div className="space-y-0.5">
                                            <div className="text-sm font-medium text-white">
                                                {store.name}
                                            </div>
                                            <div className="text-xs text-neutral-400">
                                                /store/<span className="text-neutral-300">{store.slug}</span>
                                            </div>
                                        </div>

                                        {/* Right: Metadata & Action */}
                                        <div className="flex items-center gap-3">
                                            <span className="text-[11px] text-neutral-500 border border-neutral-800 bg-neutral-950/60 px-2 py-0.5">
                                                ID #{store.id}
                                            </span>
                                            <a
                                                href={`/store/${store.slug}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs text-neutral-300 border border-neutral-700 px-2.5 py-1 hover:bg-white hover:text-black hover:border-white transition-colors"
                                            >
                                                Visit ↗
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </form>
            </div>
        </div>
    )
}
