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
    <div className="flex flex-col items-center min-h-full">
      <div className=" w-full flex-1">
        {/* Account Section */}
        <section className="px-6 py-5 border-b border-neutral-800">
          <h2 className="text-xs uppercase tracking-wider text-neutral-400 mb-4">
            Account
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 border border-neutral-800 divide-y sm:divide-y-0 sm:divide-x divide-neutral-800">
            <div className="p-4">
              <div className="text-xs text-neutral-400">Name</div>
              <div className="mt-1 text-sm text-white">
                {session?.user.name ?? '—'}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs text-neutral-400">Email</div>
              <div className="mt-1 text-sm text-white">
                {session?.user.email ?? '—'}
              </div>
            </div>
          </div>
        </section>

        {/* Session / Danger Zone Section */}
        <section className="px-6 py-5">
          <h2 className="text-xs uppercase tracking-wider text-neutral-400 mb-4">
            Session
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-neutral-800 p-4">
            <div>
              <div className="text-sm text-white">Sign out of your account</div>
              <div className="text-xs text-neutral-400 mt-0.5">
                Ends your current session on this browser.
              </div>
            </div>

            <Button
              className="border-red-500/40 text-red-400 hover:bg-red-500 hover:text-black hover:border-red-500 shrink-0"
              onClick={handleSignOut}
            >
              Logout
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
