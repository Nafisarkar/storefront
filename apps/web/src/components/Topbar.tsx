import { Link } from '@tanstack/react-router'

const Topbar = () => {
    return (
        <div className='flex gap-5 px-4 py-4 items-center border-b border-gray-800'>
            <Link to='/dashboard' className='hover:underline'>Deshboard</Link>
        </div>
    )
}

export default Topbar
