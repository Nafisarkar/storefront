import { createFileRoute } from '@tanstack/react-router'
import { useSession } from '../../lib/auth-client'

export const Route = createFileRoute('/dashboard/')({
    component: RouteComponent,
})

function RouteComponent() {
    const { data: session } = useSession()

    return (
        <div className="mx-auto w-full max-w-6xl px-6 py-10">
            <h1 className="text-xl font-medium tracking-tight text-neutral-100">Overview</h1>
            <p className="mt-1 text-xs text-neutral-500">
                {session?.user.name
                    ? `Welcome back, ${session.user.name}.`
                    : 'Welcome back.'}
            </p>
        </div>
    )
}
