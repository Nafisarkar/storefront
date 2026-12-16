import { createFileRoute, Navigate, redirect, useRouter } from '@tanstack/react-router'
import { authClient, signIn, signOut, signUp, useSession } from '../lib/auth-client'
import React, { useState } from 'react'
import Button from '../components/Button'

export const Route = createFileRoute('/')({
    beforeLoad: async () => {
        const { data: session } = await authClient.getSession();
        if (!session) {
            throw redirect({ to: "/dashboard" })
        }
    },
    component: RouteComponent,
})

function RouteComponent() {
    const router = useRouter()
    const { data: session, isPending } = useSession()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isSignUp, setIsSignUp] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError('')
        setSubmitting(true)

        if (isSignUp) {
            const { error } = await signUp.email(
                {
                    email,
                    password,
                    name: email.split('@')[0],
                },
                {
                    onSuccess: () => {
                        router.navigate({ to: '/dashboard' })
                    },
                }
            )
            if (error) setError(error.message ?? 'Sign up failed')
        } else {
            const { error } = await signIn.email(
                {
                    email,
                    password,
                },
                {
                    onSuccess: () => {
                        router.navigate({ to: '/dashboard' })
                    },
                }
            )
            if (error) setError(error.message ?? 'Sign in failed')
        }

        setSubmitting(false)
    }

    if (isPending) {
        return <div className="h-screen flex items-center justify-center">Loading...</div>
    }

    if (session) {
        return <Navigate to='/dashboard' replace />
    }

    if (!session) {
        return (
            <div className="h-screen flex items-center justify-center px-6 py-6">
                {/* left */}
                <div className='w-1/2 bg-gray-100 h-full rounded-lg'></div>
                {/* right */}
                <div className='w-1/2 flex items-center justify-center'>
                    <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full max-w-sm">
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="border border-neutral-700 bg-neutral-800 px-3 py-2"
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="border border-neutral-700 bg-neutral-800 px-3 py-2"
                        />
                        {error && <p className="text-red-400 text-xs">{error}</p>}

                        <Button type="submit" variant="primary" disabled={submitting}>
                            {submitting
                                ? isSignUp
                                    ? 'Creating account...'
                                    : 'Signing in...'
                                : isSignUp
                                    ? 'Sign Up'
                                    : 'Sign In'}
                        </Button>

                        <button
                            type="button"
                            className="text-xs text-left hover:underline cursor-pointer"
                            onClick={() => {
                                setIsSignUp(!isSignUp)
                                setError('')
                            }}
                        >
                            {isSignUp ? 'Already have an account? Sign In' : 'Create an account?'}
                        </button>
                    </form>
                </div>
            </div>
        )
    }

    return (
        <div className="h-screen flex items-center justify-center px-6 py-6">
            {/* left */}
            <div className="w-1/2 bg-gray-100 h-full rounded-lg"></div>
            {/* right */}
            <div className="w-1/2 flex items-center justify-center">
                <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full max-w-sm">
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="border border-neutral-700 bg-neutral-800 px-3 py-2"
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="border border-neutral-700 bg-neutral-800 px-3 py-2"
                    />
                    {error && <p className="text-red-400 text-xs">{error}</p>}

                    <Button type="submit" variant="primary" disabled={submitting}>
                        {submitting
                            ? isSignUp
                                ? 'Creating account...'
                                : 'Signing in...'
                            : isSignUp
                                ? 'Sign Up'
                                : 'Sign In'}
                    </Button>

                    <button
                        type="button"
                        className="text-xs text-left hover:underline cursor-pointer"
                        onClick={() => {
                            setIsSignUp(!isSignUp)
                            setError('')
                        }}
                    >
                        {isSignUp ? 'Already have an account? Sign In' : 'Create an account?'}
                    </button>
                </form>
            </div>
        </div>
    )
}
