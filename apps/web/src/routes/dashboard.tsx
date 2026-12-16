import { createFileRoute } from '@tanstack/react-router'
import { useSession } from '../lib/auth-client'

export const Route = createFileRoute('/dashboard')({
  component: RouteComponent,
})

function RouteComponent() {
  const { data } = useSession()
  return <div className='p-6 space-y-4'>Hello {data?.user.name}</div>
}
