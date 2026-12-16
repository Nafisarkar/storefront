import { useSession } from '../lib/auth-client'
import Sidebarelement from './Sidebarelement';

const Sidebar = () => {
    const { data: session } = useSession();
    return (
        <div className='w-80 border-r border-gray-800 h-screen'>
            <div className='flex items-center text-xl border-b border-gray-800 h-12 px-4'>{session?.user.name.toUpperCase()}</div>
            <Sidebarelement path={"/dashboard"}>Dashboard</Sidebarelement>
            <Sidebarelement path={"/dashboard/shops"}>Shops</Sidebarelement>
        </div>
    )
}

export default Sidebar
