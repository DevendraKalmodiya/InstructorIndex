import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { setUser } from '@/redux/authSlice'
import api from '@/lib/axios'
import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

const Login = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [input, setInput] = useState({
        email:"",
        password:""
    })

    const isLegacyEnabled = import.meta.env.VITE_LEGACY_LOGIN === 'true'

    const handleHubLogin = () => {
        // Rule 1: Login CSRF - generate random state and store in sessionStorage
        const state = window.crypto?.randomUUID 
            ? window.crypto.randomUUID() 
            : Math.random().toString(36).substring(2) + Date.now().toString(36);
        sessionStorage.setItem('oauth_state', state);

        const hubUrl = import.meta.env.VITE_HUB_URL || 'http://localhost:5174';
        const redirectUri = `${window.location.origin}/auth/callback`;
        window.location.href = `${hubUrl}/authorize?client_id=learn&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
    }

    React.useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('auto_sso') === '1') {
            handleHubLogin();
        }
    }, []);

    const handleChange = (e) => {
        const {name, value} = e.target
        setInput((prev) => ({
            ...prev,
            [name]: value,
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const response = await api.post('/user/login', input, {
                headers: { "Content-Type": "application/json" },
                withCredentials: true
            })
            if (response.data.success) {
                navigate('/')
                dispatch(setUser(response.data.user))
                toast.success(response.data.message)
            } else {
                toast.error(response.data.message || "Something went wrong")
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Login failed")
        }
    }

    return (
        <div className='flex justify-center items-center min-h-screen bg-gray-100 px-4'>
            <div className='bg-white shadow-lg rounded-xl p-8 max-w-md w-full'>
                <h1 className='text-2xl font-bold text-center text-gray-800 mb-2'>Welcome Back</h1>
                <p className='text-center text-gray-600 mb-6 text-sm'>Sign in to your Learn account</p>
               
                {/* Unified Career Hub SSO Button */}
                <Button 
                    onClick={handleHubLogin} 
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
                >
                    Continue with Career Hub
                </Button>

                {isLegacyEnabled && (
                    <>
                        <div className='flex items-center my-6'>
                            <hr className='flex-grow border-gray-300' />
                            <span className='mx-3 text-gray-400 text-xs uppercase tracking-wider'>or password</span>
                            <hr className='flex-grow border-gray-300' />
                        </div>

                        <div className='mb-4'>
                            <Label>Email Address</Label>
                            <Input 
                                placeholder="Enter Your Email" 
                                type="email"
                                name="email" 
                                value={input.email} 
                                onChange={handleChange}
                            />
                        </div>
                        <div className='mb-4'>
                            <Label>Password</Label>
                            <Input 
                                placeholder="Enter Your Password" 
                                type="password"
                                name="password" 
                                value={input.password} 
                                onChange={handleChange}
                            />
                        </div>
                        
                        <Button onClick={handleSubmit} className="w-full bg-slate-800 hover:bg-slate-900 text-white">
                            Login with Password
                        </Button>
                    </>
                )}

                <p className='text-center mt-6 text-sm text-gray-500'>
                    Need an account?{' '}
                    <button 
                        onClick={handleHubLogin}
                        className='text-blue-600 hover:underline font-medium'
                    >
                        Sign up via Hub
                    </button>
                </p>
            </div>
        </div>
    )
}

export default Login
