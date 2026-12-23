import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/$slug')({
  component: StorefrontLayout,
})

function StorefrontLayout() {
  return <Outlet />
}
