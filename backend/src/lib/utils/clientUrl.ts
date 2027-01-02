/**
 * Link to a page of the web app. CLIENT_BASE_URL may list several allowed
 * origins separated by commas; links always use the first one.
 */
export const clientUrl = (path: string) => {
    const [origin] = (process.env.CLIENT_BASE_URL ?? 'http://localhost:5173').split(',');
    return `${origin.trim().replace(/\/$/, '')}${path}`;
};
