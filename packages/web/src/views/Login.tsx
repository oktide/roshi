import { useState, type FormEvent } from 'react'
import { useSession } from '../hooks/useSession'

export function Login() {
  const { login } = useSession()
  const [handle, setHandle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(handle)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
      setLoading(false)
    }
  }

  return (
    <div>
      <h2>Log in with your AT Protocol account</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="yourname.bsky.social"
            style={{ padding: '0.5rem', fontSize: '1rem', width: '100%', maxWidth: 300 }}
            disabled={loading}
          />
        </div>
        <button type="submit" disabled={loading || !handle.trim()}>
          {loading ? 'Redirecting...' : 'Login'}
        </button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </form>
    </div>
  )
}
