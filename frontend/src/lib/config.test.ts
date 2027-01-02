import { afterEach, describe, expect, it, vi } from 'vitest'

const load = async (env: Record<string, string>) => {
  vi.resetModules()
  for (const [key, value] of Object.entries({ VITE_API_URL: '', VITE_SOFTWARE_END: '', ...env })) vi.stubEnv(key, value)
  return import('./config')
}

describe('config', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('uses VITE_API_URL for requests, live updates and GitHub sign-in', async () => {
    const config = await load({ VITE_API_URL: 'https://api.example.com/api/', VITE_SOFTWARE_END: 'production' })
    expect(config.API_URL).toBe('https://api.example.com/api')
    expect(config.SOCKET_ORIGIN).toBe('https://api.example.com')
    expect(config.GITHUB_LOGIN_URL).toBe('https://api.example.com/api/auth/github/login')
  })

  it('falls back to the same site in production and localhost in development', async () => {
    const production = await load({ VITE_SOFTWARE_END: 'production' })
    expect(production.API_URL).toBe('/api')
    expect(production.SOCKET_ORIGIN).toBe(window.location.origin)
    expect((await load({})).API_URL).toBe('http://localhost:5000/api')
  })
})
