import React from 'react'
import { twMerge } from 'tailwind-merge'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

function Button({
    children,
    className = '',
    variant = 'secondary',
    type = 'button',
    ...props
}: ButtonProps) {
    const baseStyles =
        'inline-flex items-center justify-center gap-1.5 border px-3 py-2 text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30'

    const variants = {
        primary:
            'border-white bg-white text-neutral-950 hover:border-neutral-200 hover:bg-neutral-200',
        secondary:
            'border-neutral-800 bg-transparent text-neutral-100 hover:border-neutral-700 hover:bg-neutral-900',
        ghost:
            'border-transparent bg-transparent text-neutral-400 hover:bg-neutral-900 hover:text-white',
        danger:
            'border-red-500/30 bg-transparent text-red-400 hover:border-red-500 hover:bg-red-500 hover:text-neutral-950',
    }

    return (
        <button type={type} className={twMerge(baseStyles, variants[variant], className)} {...props}>
            {children}
        </button>
    )
}

export default Button
