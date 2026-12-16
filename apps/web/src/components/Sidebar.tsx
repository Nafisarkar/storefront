import { Settings, User } from 'lucide-react';
import { useSession } from '../lib/auth-client'
import Sidebarelement from './Sidebarelement';

const Sidebar = () => {
    const { data: session } = useSession();
    return (
        <div className='w-80 border-r border-gray-800 h-screen flex flex-col justify-between'>
            <div className='flex flex-col'>
                <Sidebarelement path={"/dashboard"}>Dashboard</Sidebarelement>
                <Sidebarelement path={"/dashboard/shops"}>Shops</Sidebarelement>
            </div>
            <div >
                <Sidebarelement path={"/dashboard/settings"} className='flex flex-row items-center justify-between border-t'>{session?.user.name.toUpperCase()}<User size={16} /></Sidebarelement>
            </div>
        </div>
    )
}

export default Sidebar
