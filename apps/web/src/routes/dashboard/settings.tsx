import { createFileRoute, useRouter } from '@tanstack/react-router'
import Button from '../../components/Button'
import { signOut, useSession } from '../../lib/auth-client'

export const Route = createFileRoute('/dashboard/settings')({
  component: RouteComponent,
})

function RouteComponent() {
  const router = useRouter()
  const { data: session } = useSession()

  const handleSignOut = () => {
    signOut({
      fetchOptions: {
        onSuccess: () => {
          router.navigate({ to: '/', replace: true })
        },
      },
    })
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-6 py-10">
      <header>
        <h1 className="text-xl font-medium tracking-tight text-neutral-100">Settings</h1>
        <p className="mt-1 text-xs text-neutral-500">Your account and session.</p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xs uppercase tracking-wider text-neutral-500">Account</h2>
        <dl className="divide-y divide-neutral-800 rounded border border-neutral-800 sm:grid sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <dt className="text-xs text-neutral-500">Name</dt>
            <dd className="mt-1 truncate text-sm text-neutral-100">
              {session?.user.name ?? '—'}
            </dd>
          </div>
          <div className="p-4">
            <dt className="text-xs text-neutral-500">Email</dt>
            <dd className="mt-1 truncate text-sm text-neutral-100">
              {session?.user.email ?? '—'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4">
        <h2 className="text-xs uppercase tracking-wider text-neutral-500">Session</h2>
        <div className="flex items-center justify-between gap-4 rounded border border-neutral-800 px-4 py-3.5">
          <div>
            <div className="text-sm text-neutral-100">Sign out</div>
            <div className="mt-0.5 text-xs text-neutral-500">
              End your session on this browser.
            </div>
          </div>
          <Button variant="danger" className="shrink-0" onClick={handleSignOut}>
            Log out
          </Button>
        </div>
      </section>
    </div>
  )
}
