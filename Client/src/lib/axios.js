import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:3000/api/v1' : '/api/v1'),
    withCredentials: true,
});

export default api;
