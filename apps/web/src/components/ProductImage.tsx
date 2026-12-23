import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

type ProductImageProps = {
  src: string | null
  alt: string
  className?: string
  imgClassName?: string
}

export default function ProductImage({
  src,
  alt,
  className = '',
  imgClassName = '',
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, var(--shop-surface-hover), var(--shop-surface))',
      }}
      className={twMerge(
        'flex items-center justify-center overflow-hidden text-[var(--shop-subtle)]',
        className,
      )}
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className={twMerge('h-full w-full object-cover', imgClassName)}
        />
      ) : (
        <ShoppingBag size={26} strokeWidth={1.5} aria-hidden="true" />
      )}
    </div>
  )
}
