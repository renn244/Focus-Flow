import { clientUrl } from './clientUrl';

describe('clientUrl', () => {
    const original = process.env.CLIENT_BASE_URL;
    afterEach(() => {
        if (original === undefined) delete process.env.CLIENT_BASE_URL;
        else process.env.CLIENT_BASE_URL = original;
    });

    it('uses the first address of the list, without a double slash', () => {
        process.env.CLIENT_BASE_URL = 'https://focusflow.example.com/, http://localhost:5173';
        expect(clientUrl('/projects')).toBe('https://focusflow.example.com/projects');
    });

    it('falls back to the local frontend', () => {
        delete process.env.CLIENT_BASE_URL;
        expect(clientUrl('/projects')).toBe('http://localhost:5173/projects');
    });
});
