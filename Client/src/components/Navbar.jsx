import React from 'react'
import { GraduationCap } from 'lucide-react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import api from '@/lib/axios'
import { setUser } from '@/redux/authSlice';
import { toast } from 'sonner';

const Navbar = () => {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { user } = useSelector(store => store.auth)

    const logoutHandler = async (e) => {
        try {
            const res = await api.get('/user/logout');
            if(res.data.success){
                navigate('/')
                dispatch(setUser(null))
                toast.success(res.data.message)
            }
        } catch (error) {
            console.log(error);
            toast.error(error.response.data.message)
        }
    }
    return (
        <div className='bg-gray-900 z-50 w-full py-3 fixed top-0'>
            <div className='max-w-7xl mx-auto flex justify-between items-center'>
                {/* logo section with Career Hub link */}
                <div className='flex items-center gap-4'>
                    <a
                        href={import.meta.env.VITE_HUB_URL || 'http://localhost:5174'}
                        className='text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1.5 transition-colors border border-gray-700 hover:border-gray-500 rounded-lg px-2.5 py-1.5 bg-gray-800/60'
                    >
                        <span>&larr;</span> Career Hub
                    </a>
                    <Link to='/'>
                        <div className='flex gap-1 items-center'>
                            <GraduationCap className='text-gray-300 w-8 h-8' />
                            <h1 className='text-gray-300 text-2xl font-bold'>InstructorIndex</h1>
                        </div>
                    </Link>
                </div>

                {/* menu section */}
                <nav>
                    <ul className='flex gap-7 text-xl items-center font-semibold text-white'>
                        <Link to="/"><li className='cursor-pointer'>Home</li></Link>
                        <Link to="/courses"><li className='cursor-pointer'>Courses</li></Link>

                        {
                            !user ? (
                                <div className='flex gap-3'>
                                    <Link to="/login"><Button className="bg-blue-500 hover:bg-blue-600">Login</Button></Link>
                                    <Link to="/signup"><Button className="bg-gray-700 hover:bg-gray-800">Signup</Button></Link>
                                </div>
                            ) : (
                                <div className='flex items-center gap-7'>
                                    {
                                        user.role === "instructor" && <Link to="/admin/dashboard"><li className='cursor-pointer'>Admin</li></Link>
                                    }
                                    <Link to="/profile">
                                        <Avatar>
                                            <AvatarImage src={user.photoUrl} alt="@shadcn" />
                                            <AvatarFallback>CN</AvatarFallback>
                                        </Avatar>
                                    </Link>

                                    <Button onClick={logoutHandler} className="bg-blue-500 hover:bg-blue-600">Logout</Button>
                                </div>
                            )
                        }
                    </ul>
                </nav>
            </div>
        </div>
    )
}

export default Navbar
