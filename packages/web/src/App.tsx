import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionProvider, useSessionValue } from './hooks/useSession'
import { Login } from './views/Login'
import { Dashboard } from './views/Dashboard'

const queryClient = new QueryClient()

export function App() {
  const session = useSessionValue()

  return (
    <QueryClientProvider client={queryClient}>
    <SessionProvider value={session}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '1rem' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h1 style={{ margin: 0 }}>Roshi</h1>
          {session.authenticated && (
            <button onClick={session.logout}>Logout</button>
          )}
        </header>
        <main>
          {session.loading ? (
            <p>Loading...</p>
          ) : session.authenticated ? (
            <Dashboard />
          ) : (
            <Login />
          )}
        </main>
      </div>
    </SessionProvider>
    </QueryClientProvider>
  )
}
