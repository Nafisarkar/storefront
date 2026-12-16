import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import Sidebar from '../components/Sidebar'
import { getAuthSession } from '../lib/auth-client'
import Topbar from '../components/Topbar'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const auth = await getAuthSession()
    if (!auth?.session) {
      throw redirect({ to: '/' })
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  return <div className="h-screen flex overflow-hidden">
    <Sidebar />
    <main className="flex-1 overflow-y-auto">
      <Topbar />
      <Outlet />
    </main>
  </div>
}
