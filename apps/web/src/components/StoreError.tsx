import { useRouter } from '@tanstack/react-router'

type StoreErrorProps = {
  title?: string
  message?: string
}

export default function StoreError({
  title = 'Could not load store',
  message = 'Something went wrong while loading this storefront.',
}: StoreErrorProps) {
  const router = useRouter()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-lg font-medium tracking-tight text-neutral-100">{title}</h1>
      <p className="text-xs text-neutral-500">{message}</p>
      <button
        type="button"
        onClick={() => router.invalidate()}
        className="mt-2 text-xs text-neutral-400 underline underline-offset-4 transition-colors hover:text-white cursor-pointer"
      >
        Try again
      </button>
    </div>
  )
}
