import { getDb } from './index.js'

interface WorkoutRow {
  uri: string
  author_did: string
  activity_type: string
  title: string | null
  notes: string | null
  details: Record<string, unknown>
  created_at: Date
  indexed_at: Date
}

export async function upsertWorkout(workout: {
  uri: string
  authorDid: string
  activityType: string
  title?: string
  notes?: string
  details: Record<string, unknown>
  createdAt: string
}): Promise<void> {
  const db = getDb()
  await db.query(
    `INSERT INTO workout (uri, author_did, activity_type, title, notes, details, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (uri) DO UPDATE SET
       activity_type = EXCLUDED.activity_type,
       title = EXCLUDED.title,
       notes = EXCLUDED.notes,
       details = EXCLUDED.details,
       created_at = EXCLUDED.created_at,
       indexed_at = NOW()`,
    [
      workout.uri,
      workout.authorDid,
      workout.activityType,
      workout.title ?? null,
      workout.notes ?? null,
      JSON.stringify(workout.details),
      workout.createdAt,
    ],
  )
}

export async function deleteWorkout(uri: string): Promise<void> {
  const db = getDb()
  await db.query('DELETE FROM workout WHERE uri = $1', [uri])
}

export async function getWorkoutsByAuthor(
  did: string,
  cursor?: string,
  limit = 25,
): Promise<{ workouts: WorkoutRow[]; cursor?: string }> {
  const db = getDb()

  let query = `SELECT * FROM workout WHERE author_did = $1`
  const params: unknown[] = [did]

  if (cursor) {
    query += ` AND created_at < $${params.length + 1}`
    params.push(new Date(cursor))
  }

  query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`
  params.push(limit + 1) // fetch one extra to determine if there's a next page

  const { rows } = await db.query<WorkoutRow>(query, params)

  const hasMore = rows.length > limit
  const workouts = hasMore ? rows.slice(0, limit) : rows
  const nextCursor = hasMore
    ? workouts[workouts.length - 1].created_at.toISOString()
    : undefined

  return { workouts, cursor: nextCursor }
}
