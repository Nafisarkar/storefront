import { Link, type LinkProps } from '@tanstack/react-router'
import React from 'react'

type SidebarElementProps = {
    children: React.ReactNode,
    path: LinkProps['to'],
    className?: string
}

function Sidebarelement({ children, className = '', path, ...props }: SidebarElementProps) {
    const baseStyles = 'block px-6 py-3 border-b border-neutral-800 hover:bg-gray-100 hover:text-black cursor-pointer'
    return (
        <Link
            to={path}
            className={`${baseStyles} ${className}`}
            {...props}
        >
            {children}
        </Link>
    )
}

export default Sidebarelement
