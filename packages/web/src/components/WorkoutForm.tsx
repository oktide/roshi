import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'

interface ExerciseSet {
  reps: number
  weightGrams: number
  completed: boolean
}

interface Exercise {
  name: string
  sets: ExerciseSet[]
}

interface WorkoutFormProps {
  onSuccess: () => void
}

async function createWorkout(body: Record<string, unknown>): Promise<{ uri: string }> {
  const res = await fetch('/api/workouts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Failed to create workout')
  }
  return res.json()
}

export function WorkoutForm({ onSuccess }: WorkoutFormProps) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [exercises, setExercises] = useState<Exercise[]>([
    { name: '', sets: [{ reps: 0, weightGrams: 0, completed: true }] },
  ])

  const mutation = useMutation({
    mutationFn: createWorkout,
    onSuccess,
  })

  function addExercise() {
    setExercises([...exercises, { name: '', sets: [{ reps: 0, weightGrams: 0, completed: true }] }])
  }

  function addSet(exerciseIdx: number) {
    const updated = [...exercises]
    updated[exerciseIdx].sets.push({ reps: 0, weightGrams: 0, completed: true })
    setExercises(updated)
  }

  function updateExerciseName(idx: number, name: string) {
    const updated = [...exercises]
    updated[idx].name = name
    setExercises(updated)
  }

  function updateSet(exIdx: number, setIdx: number, field: keyof ExerciseSet, value: number | boolean) {
    const updated = [...exercises]
    const set = { ...updated[exIdx].sets[setIdx] }
    if (field === 'completed') {
      set.completed = value as boolean
    } else {
      set[field] = value as number
    }
    updated[exIdx].sets[setIdx] = set
    setExercises(updated)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()

    const validExercises = exercises.filter((ex) => ex.name.trim())
    if (validExercises.length === 0) return

    mutation.mutate({
      activityType: 'weightlifting',
      title: title.trim() || undefined,
      notes: notes.trim() || undefined,
      details: {
        $type: 'app.roshi.workout#weightliftingDetails',
        exercises: validExercises.map((ex) => ({
          $type: 'app.roshi.workout#exercise',
          name: ex.name,
          sets: ex.sets.map((s) => ({
            $type: 'app.roshi.workout#exerciseSet',
            reps: s.reps,
            weightGrams: s.weightGrams,
            completed: s.completed,
          })),
        })),
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: '1px solid #ccc', borderRadius: 8, padding: '1rem', marginBottom: '1rem' }}>
      <h3 style={{ marginTop: 0 }}>New Weightlifting Workout</h3>

      <div style={{ marginBottom: '0.75rem' }}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Workout title (optional)"
          style={{ width: '100%', padding: '0.4rem', fontSize: '1rem' }}
        />
      </div>

      {exercises.map((ex, exIdx) => (
        <div key={exIdx} style={{ border: '1px solid #eee', borderRadius: 4, padding: '0.75rem', marginBottom: '0.5rem' }}>
          <input
            type="text"
            value={ex.name}
            onChange={(e) => updateExerciseName(exIdx, e.target.value)}
            placeholder="Exercise name"
            style={{ width: '100%', padding: '0.4rem', marginBottom: '0.5rem' }}
          />
          {ex.sets.map((set, setIdx) => (
            <div key={setIdx} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.25rem', alignItems: 'center' }}>
              <label style={{ fontSize: '0.875rem' }}>
                Reps:
                <input
                  type="number"
                  min={0}
                  value={set.reps}
                  onChange={(e) => updateSet(exIdx, setIdx, 'reps', parseInt(e.target.value) || 0)}
                  style={{ width: 60, marginLeft: 4 }}
                />
              </label>
              <label style={{ fontSize: '0.875rem' }}>
                Weight (kg):
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={set.weightGrams / 1000}
                  onChange={(e) => updateSet(exIdx, setIdx, 'weightGrams', Math.round(parseFloat(e.target.value || '0') * 1000))}
                  style={{ width: 80, marginLeft: 4 }}
                />
              </label>
              <label style={{ fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={set.completed}
                  onChange={(e) => updateSet(exIdx, setIdx, 'completed', e.target.checked)}
                />
                Done
              </label>
            </div>
          ))}
          <button type="button" onClick={() => addSet(exIdx)} style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
            + Add Set
          </button>
        </div>
      ))}

      <button type="button" onClick={addExercise} style={{ marginBottom: '0.75rem' }}>
        + Add Exercise
      </button>

      <div style={{ marginBottom: '0.75rem' }}>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional)"
          rows={2}
          style={{ width: '100%', padding: '0.4rem' }}
        />
      </div>

      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving...' : 'Save Workout'}
      </button>
      {mutation.error && (
        <p style={{ color: 'red' }}>{(mutation.error as Error).message}</p>
      )}
    </form>
  )
}
