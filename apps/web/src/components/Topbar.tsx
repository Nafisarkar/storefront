import { Link } from '@tanstack/react-router'

const Topbar = () => {
    return (
        <div className='flex gap-5  items-center p-6'>
            <Link to='/' className='hover:underline'>Home</Link>
            <Link to='/dashboard' className='hover:underline'>Deshboard</Link>
        </div>
    )
}

export default Topbar
