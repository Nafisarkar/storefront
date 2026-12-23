import React from 'react'
import { twMerge } from 'tailwind-merge'

type InputProps = React.InputHTMLAttributes<HTMLInputElement>

function Input({ className = '', ...props }: InputProps) {
    return (
        <input
            className={twMerge(
                'w-full border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 transition-colors focus:border-neutral-400 focus:outline-none disabled:opacity-50',
                className,
            )}
            {...props}
        />
    )
}

export default Input
