import React from 'react'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'default' | 'primary'
}

function Button({
    children,
    className = '',
    variant = 'default',
    type = 'button',
    ...props
}: ButtonProps) {
    const baseStyles =
        'border px-4 py-2 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'

    const variants = {
        default: 'border-neutral-700 bg-transparent text-white hover:bg-neutral-800',
        primary: 'border-white bg-white text-neutral-900 hover:bg-neutral-200',
    }
    return (
        <button type={type} className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
            {children}
        </button>
    )
}

export default Button
