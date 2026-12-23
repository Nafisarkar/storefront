import { Link } from '@tanstack/react-router'

type NotfoundProps = {
  title?: string
  description?: string
}

function Notfound({
  title = 'Page not found',
  description = 'The page you are looking for does not exist or may have been removed.',
}: NotfoundProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-neutral-600">404</p>
      <h1 className="text-lg font-medium tracking-tight text-neutral-100">{title}</h1>
      <p className="max-w-sm text-xs text-neutral-500">{description}</p>
      <Link
        to="/"
        className="mt-2 text-xs text-neutral-400 underline underline-offset-4 transition-colors hover:text-white"
      >
        Back to home
      </Link>
    </div>
  )
}

export default Notfound
