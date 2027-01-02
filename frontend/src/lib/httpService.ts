import axios from 'axios';
import { API_URL } from './config';

const axiosInstance = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    },
    validateStatus: (status) => {
        if(status === 401) {
            return false;
        }
        return true
    }
})

axiosInstance.interceptors.request.use((config) => {
    const accessToken = localStorage.getItem('access_token');

    if(accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`
    }

    return config;
}, (error) => Promise.reject(error));

// handle response interceptor later here for refresh token logic


export default axiosInstance;