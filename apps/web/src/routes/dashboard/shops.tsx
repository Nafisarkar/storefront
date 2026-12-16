import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/shops')({
    component: RouteComponent,
})

function RouteComponent() {
    return <div>Hello "/dashboard/shops"!</div>
}
