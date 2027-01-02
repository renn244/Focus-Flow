const isProduction = import.meta.env.VITE_SOFTWARE_END === 'production';

/**
 * Where the backend lives, including /api. Set VITE_API_URL when it runs on another
 * address; without it, production expects the API on the same site.
 */
export const API_URL = (
    import.meta.env.VITE_API_URL || (isProduction ? '/api' : 'http://localhost:5000/api')
).replace(/\/$/, '');

/** Live updates connect to the same server, without the /api path. */
export const SOCKET_ORIGIN = new URL(API_URL, window.location.origin).origin;

export const GITHUB_LOGIN_URL = `${API_URL}/auth/github/login`;
