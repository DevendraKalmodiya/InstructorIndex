import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setUser } from '@/redux/authSlice';
import api from '@/lib/axios';
import { toast } from 'sonner';
import { Loader2, AlertCircle } from 'lucide-react';

export default function Callback() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [error, setError] = useState(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;
    // Add no-referrer policy dynamically for this route
    let meta = document.querySelector('meta[name="referrer"]');
    let createdMeta = false;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'referrer';
      meta.content = 'no-referrer';
      document.head.appendChild(meta);
      createdMeta = true;
    } else {
      meta.content = 'no-referrer';
    }

    async function handleExchange() {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      const state = urlParams.get('state');

      // Rule 1: Login CSRF check against sessionStorage
      const savedState = sessionStorage.getItem('oauth_state');
      // Delete stored state immediately on use to prevent reuse
      sessionStorage.removeItem('oauth_state');

      // Rule 2: Clean URL immediately
      window.history.replaceState({}, document.title, window.location.pathname);

      // Explicitly reject missing, undefined string, or mismatched state
      const isInvalidState = !state || state === 'undefined' || state === 'null';
      const isInvalidSaved = !savedState || savedState === 'undefined' || savedState === 'null';

      if (!code || isInvalidState || isInvalidSaved || state !== savedState) {
        setError('CSRF validation failed: Missing, invalid, or mismatched state parameter.');
        return;
      }

      const redirectUri = `${window.location.origin}/auth/callback`;

      try {
        const response = await api.post(
          '/auth/exchange',
          { code, redirect_uri: redirectUri },
          { headers: { 'Content-Type': 'application/json' }, withCredentials: true }
        );

        if (response.data.success) {
          dispatch(setUser(response.data.user));
          toast.success(response.data.message || 'Signed in successfully');
          navigate('/');
        } else {
          setError(response.data.message || 'Authentication exchange failed');
        }
      } catch (err) {
        const errMsg = err.response?.data?.message || 'Server error during authentication exchange';
        setError(errMsg);
      }
    }

    handleExchange();

    return () => {
      if (createdMeta && meta) {
        document.head.removeChild(meta);
      }
    };
  }, [navigate, dispatch]);

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100 p-4">
        <div className="bg-white shadow-lg rounded-xl p-8 max-w-md w-full text-center">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={24} />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Authentication Failed</h2>
          <p className="text-sm text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="flex items-center gap-3 text-gray-600">
        <Loader2 size={24} className="animate-spin text-blue-600" />
        <span className="font-medium">Signing in with Career Hub...</span>
      </div>
    </div>
  );
}

