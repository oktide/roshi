import { Router } from 'express'
import { Client } from '@atproto/lex'
import { getSession, getDid } from '../auth/session.js'
import { getWorkoutsByAuthor, upsertWorkout } from '../db/workouts.js'
import * as AppRoshiWorkout from '@roshi/common/src/lexicon/app/roshi/workout.defs.js'

const router = Router()

router.get('/api/workouts', async (req, res) => {
  const did = (req.query.did as string) || getDid(req)
  if (!did) {
    res.status(400).json({ error: 'DID is required (query param or auth)' })
    return
  }

  const cursor = req.query.cursor as string | undefined
  const limit = Math.min(parseInt(req.query.limit as string) || 25, 100)

  try {
    const result = await getWorkoutsByAuthor(did, cursor, limit)
    res.json(result)
  } catch (err) {
    console.error('Error fetching workouts:', err)
    res.status(500).json({ error: 'Failed to fetch workouts' })
  }
})

router.post('/api/workouts', async (req, res) => {
  const session = await getSession(req)
  if (!session) {
    res.status(401).json({ error: 'Not authenticated' })
    return
  }

  try {
    const { activityType, title, notes, details } = req.body

    // Build the record
    const createdAt = new Date().toISOString()
    const record = AppRoshiWorkout.$build({
      activityType,
      title,
      notes,
      details,
      createdAt,
    })

    // Write to user's PDS
    const lexClient = new Client(session)
    const result = await lexClient.create(AppRoshiWorkout.main, record)

    // Optimistic local write
    await upsertWorkout({
      uri: result.uri,
      authorDid: session.did,
      activityType,
      title,
      notes,
      details,
      createdAt,
    })

    res.json({ success: true, uri: result.uri })
  } catch (err) {
    console.error('Error creating workout:', err)
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create workout',
    })
  }
})

export default router
