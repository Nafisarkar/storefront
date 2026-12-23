import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import Notfound from '../components/Pages/Notfound'

const RootLayout = () => (
    <>
        <div className="h-screen flex flex-col">
            <Outlet />
        </div>
        {import.meta.env.DEV && <TanStackRouterDevtools position='bottom-right' />}
    </>
)

export const Route = createRootRoute({
    component: RootLayout,
    notFoundComponent: () => <Notfound />,
})
