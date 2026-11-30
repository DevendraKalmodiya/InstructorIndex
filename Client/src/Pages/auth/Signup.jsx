import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/axios'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

const Signup = () => {
    const navigate = useNavigate()
    const [user, setUser] = useState({
        name:"",
        email:"",
        password:"",
        role:"student"
    })

    const isLegacyEnabled = import.meta.env.VITE_LEGACY_LOGIN === 'true'

    const handleHubSignup = () => {
        const state = window.crypto?.randomUUID 
            ? window.crypto.randomUUID() 
            : Math.random().toString(36).substring(2) + Date.now().toString(36);
        sessionStorage.setItem('oauth_state', state);

        const hubUrl = import.meta.env.VITE_HUB_URL || 'http://localhost:5174';
        const redirectUri = `${window.location.origin}/auth/callback`;
        window.location.href = `${hubUrl}/authorize?client_id=learn&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
    }

    const handleChange = (e) => {
        const {name, value} = e.target;
        setUser((prev) => ({
            ...prev,
            [name]: value
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const response = await api.post('/user/register', user, {
                headers: { "Content-Type": "application/json" },
                withCredentials: true
            })
            if (response.data.success) {
                navigate('/login')
                toast.success(response.data.message)
            } else {
                toast.error(response.data.message || "Registration failed")
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Registration failed")
        }
    }

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-100 px-4'>
            <div className='bg-white shadow-lg rounded-xl p-8 max-w-md w-full'>
                <h1 className='text-2xl font-bold text-center text-gray-800 mb-2'>Create Account</h1>
                <p className='text-center text-gray-600 mb-6 text-sm'>One account across all Career Hub products</p>
                
                {/* Unified Career Hub SSO Button */}
                <Button 
                    onClick={handleHubSignup} 
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
                >
                    Continue with Career Hub
                </Button>

                {isLegacyEnabled && (
                    <>
                        <div className='flex items-center my-6'>
                            <hr className='flex-grow border-gray-300' />
                            <span className='mx-3 text-gray-400 text-xs uppercase tracking-wider'>or direct</span>
                            <hr className='flex-grow border-gray-300' />
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className='mb-4'>
                                <Label>Full Name</Label>
                                <Input 
                                    placeholder="Enter your name" 
                                    type="text" 
                                    name="name" 
                                    value={user.name} 
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className='mb-4'>
                                <Label>Email Address</Label>
                                <Input 
                                    placeholder="Enter your email" 
                                    type="email" 
                                    name="email" 
                                    value={user.email} 
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className='mb-4'>
                                <Label>Password</Label>
                                <Input 
                                    placeholder="Enter your password" 
                                    type="password" 
                                    name="password" 
                                    value={user.password} 
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <Button type="submit" className="w-full bg-slate-800 hover:bg-slate-900 text-white">
                                Register with Password
                            </Button>
                        </form>
                    </>
                )}

                <p className='text-center mt-6 text-sm text-gray-500'>
                    Already have an account?{' '}
                    <Link to="/login" className='text-blue-600 hover:underline font-medium'>
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    )
}

export default Signup
