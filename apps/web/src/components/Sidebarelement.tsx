import { Link, type LinkProps } from '@tanstack/react-router'
import React from 'react'

type SidebarElementProps = {
    children: React.ReactNode
    path: LinkProps['to']
    className?: string
}

function Sidebarelement({ children, className = '', path, ...props }: SidebarElementProps) {
    return (
        <Link
            to={path}
            activeOptions={{ exact: path === '/dashboard' }}
            className={`block whitespace-nowrap rounded px-3 py-1.5 text-xs text-neutral-500 transition-colors hover:bg-neutral-900 hover:text-neutral-200 data-[status=active]:bg-neutral-900 data-[status=active]:text-neutral-100 ${className}`}
            {...props}
        >
            {children}
        </Link>
    )
}

export default Sidebarelement
