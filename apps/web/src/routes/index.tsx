import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { getAuthSession, signIn, signUp, useSession } from '../lib/auth-client'
import React, { useState } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'

export const Route = createFileRoute('/')({
    beforeLoad: async () => {
        const auth = await getAuthSession()
        if (auth?.session) {
            throw redirect({ to: '/dashboard' })
        }
    },
    component: RouteComponent,
})

function RouteComponent() {
    const router = useRouter()
    const { isPending } = useSession()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isSignUp, setIsSignUp] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError('')

        const trimmedEmail = email.trim()
        if (!trimmedEmail) {
            setError('Email is required')
            return
        }

        setSubmitting(true)

        if (isSignUp) {
            const { error } = await signUp.email(
                {
                    email: trimmedEmail,
                    password,
                    name: trimmedEmail.split('@')[0] || trimmedEmail,
                },
                {
                    onSuccess: () => {
                        router.navigate({ to: '/dashboard' })
                    },
                },
            )
            if (error) setError(error.message ?? 'Sign up failed')
        } else {
            const { error } = await signIn.email(
                {
                    email: trimmedEmail,
                    password,
                },
                {
                    onSuccess: () => {
                        router.navigate({ to: '/dashboard' })
                    },
                },
            )
            if (error) setError(error.message ?? 'Sign in failed')
        }

        setSubmitting(false)
    }

    if (isPending) {
        return (
            <div className="flex min-h-screen items-center justify-center text-xs text-neutral-500">
                Loading...
            </div>
        )
    }

    return (
        <div className="flex min-h-screen items-center justify-center px-6 py-10">
            <div className="w-full max-w-xs space-y-6">
                <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-600">
                        storefront
                    </p>
                    <h1 className="text-xl font-medium tracking-tight text-neutral-100">
                        {isSignUp ? 'Create an account' : 'Sign in'}
                    </h1>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="space-y-1.5">
                        <label htmlFor="email" className="block text-xs text-neutral-400">
                            Email
                        </label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            disabled={submitting}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="password" className="block text-xs text-neutral-400">
                            Password
                        </label>
                        <Input
                            id="password"
                            type="password"
                            placeholder={isSignUp ? 'At least 8 characters' : '••••••••'}
                            autoComplete={isSignUp ? 'new-password' : 'current-password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={isSignUp ? 8 : undefined}
                            disabled={submitting}
                        />
                    </div>

                    {error && (
                        <p role="alert" className="text-xs text-red-400">
                            {error}
                        </p>
                    )}

                    <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                        {submitting
                            ? isSignUp
                                ? 'Creating account...'
                                : 'Signing in...'
                            : isSignUp
                                ? 'Create account'
                                : 'Sign in'}
                    </Button>
                </form>

                <button
                    type="button"
                    className="text-xs text-neutral-500 transition-colors hover:text-neutral-200 cursor-pointer"
                    onClick={() => {
                        setIsSignUp(!isSignUp)
                        setError('')
                    }}
                >
                    {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
                </button>
            </div>
        </div>
    )
}
