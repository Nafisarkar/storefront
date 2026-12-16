import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'

const RootLayout = () => (
    <>
        <div className="h-screen flex flex-col">
            <Outlet />
        </div>
        <TanStackRouterDevtools position='bottom-right' />
    </>
)

export const Route = createRootRoute({ component: RootLayout })
