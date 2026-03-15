import { useState, useEffect, useCallback, createContext, useContext } from 'react'

interface SessionState {
  authenticated: boolean
  did: string | null
  loading: boolean
  login: (handle: string) => Promise<void>
  logout: () => Promise<void>
}

const SessionContext = createContext<SessionState | null>(null)

export const SessionProvider = SessionContext.Provider

export function useSessionValue(): SessionState {
  const [authenticated, setAuthenticated] = useState(false)
  const [did, setDid] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/oauth/session', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        setAuthenticated(data.authenticated)
        setDid(data.did ?? null)
      })
      .catch(() => {
        setAuthenticated(false)
        setDid(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (handle: string) => {
    const res = await fetch('/oauth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ handle }),
    })
    const data = await res.json()
    if (data.redirectUrl) {
      window.location.href = data.redirectUrl
    } else {
      throw new Error(data.error || 'Login failed')
    }
  }, [])

  const logout = useCallback(async () => {
    await fetch('/oauth/logout', {
      method: 'POST',
      credentials: 'include',
    })
    setAuthenticated(false)
    setDid(null)
  }, [])

  return { authenticated, did, loading, login, logout }
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}
