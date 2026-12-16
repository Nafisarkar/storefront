import { Link, type LinkProps } from '@tanstack/react-router'
import React from 'react'

type SidebarElementProps = {
    children: React.ReactNode
    path: LinkProps['to']
}

function Sidebarelement({ children, path }: SidebarElementProps) {
    return (
        <Link
            to={path}
            className="block px-4 py-2 border-b border-gray-800 hover:bg-gray-100 hover:text-black cursor-pointer"
        >
            {children}
        </Link>
    )
}

export default Sidebarelement
