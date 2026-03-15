import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSession } from '../hooks/useSession'
import { WorkoutForm } from '../components/WorkoutForm'

interface Workout {
  uri: string
  author_did: string
  activity_type: string
  title: string | null
  notes: string | null
  details: Record<string, unknown>
  created_at: string
  indexed_at: string
}

async function fetchWorkouts(did: string): Promise<{ workouts: Workout[]; cursor?: string }> {
  const res = await fetch(`/api/workouts?did=${encodeURIComponent(did)}`, {
    credentials: 'include',
  })
  if (!res.ok) throw new Error('Failed to fetch workouts')
  return res.json()
}

export function Dashboard() {
  const { did } = useSession()
  const [showForm, setShowForm] = useState(false)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['workouts', did],
    queryFn: () => fetchWorkouts(did!),
    enabled: !!did,
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Your Workouts</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ New Workout'}
        </button>
      </div>

      {showForm && (
        <WorkoutForm
          onSuccess={() => {
            setShowForm(false)
            refetch()
          }}
        />
      )}

      {isLoading && <p>Loading workouts...</p>}
      {error && <p style={{ color: 'red' }}>Error: {(error as Error).message}</p>}

      {data?.workouts.length === 0 && <p>No workouts yet. Create your first one!</p>}

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {data?.workouts.map((w) => (
          <li
            key={w.uri}
            style={{
              border: '1px solid #ccc',
              borderRadius: 8,
              padding: '1rem',
              marginBottom: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{w.title || w.activity_type}</strong>
              <span style={{ color: '#666', fontSize: '0.875rem' }}>
                {new Date(w.created_at).toLocaleDateString()}
              </span>
            </div>
            <div style={{ fontSize: '0.875rem', color: '#888', marginTop: '0.25rem' }}>
              {w.activity_type}
            </div>
            {w.notes && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.875rem' }}>{w.notes}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
