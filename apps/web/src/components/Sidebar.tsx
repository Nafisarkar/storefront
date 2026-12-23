import { useSession } from '../lib/auth-client'
import Sidebarelement from './Sidebarelement'

const links = [
    { to: '/dashboard', label: 'Overview' },
    { to: '/dashboard/stores', label: 'Stores' },
    { to: '/dashboard/settings', label: 'Settings' },
] as const

const Sidebar = () => {
    const { data: session } = useSession()

    return (
        <aside className="flex w-full shrink-0 flex-col border-b border-neutral-800 md:h-screen md:w-56 md:border-b-0 md:border-r">
            <div className="flex h-14 items-center border-b border-neutral-800 px-5">
                <span className="text-sm font-medium tracking-tight text-neutral-100">storefront</span>
            </div>
            <nav className="flex flex-row gap-1 overflow-x-auto p-2 md:flex-1 md:flex-col">
                {links.map((link) => (
                    <Sidebarelement key={link.to} path={link.to}>
                        {link.label}
                    </Sidebarelement>
                ))}
            </nav>
            <div className="hidden border-t border-neutral-800 px-5 py-4 md:block">
                <div className="truncate text-xs text-neutral-300">
                    {session?.user.name ?? 'Account'}
                </div>
                <div className="truncate text-[11px] text-neutral-600">
                    {session?.user.email}
                </div>
            </div>
        </aside>
    )
}

export default Sidebar
