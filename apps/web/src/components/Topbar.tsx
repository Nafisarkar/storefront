import { useRouterState } from '@tanstack/react-router'

const Topbar = () => {
    const pathname = useRouterState({
        select: (state) => state.location.pathname
    })
    const currentSegment = pathname.split('/').filter(Boolean).at(-1) ?? 'dashboard'
    return (
        <div className='px-6 py-3 border-b border-neutral-800'>
            <div>{currentSegment}</div>
        </div>
    )
}

export default Topbar
