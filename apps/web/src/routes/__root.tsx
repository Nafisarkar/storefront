import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import Topbar from '../components/Topbar'

const RootLayout = () => (

    <>
        <div className="h-screen flex flex-col">
            <Topbar />
            <Outlet />
        </div>
        <TanStackRouterDevtools />
    </>
)

export const Route = createRootRoute({ component: RootLayout })
