import { Router } from 'express'
import { parseTapEvent, assureAdminAuth } from '@atproto/tap'
import { AtUri } from '@atproto/syntax'
import { config } from '../config.js'
import { upsertWorkout, deleteWorkout } from '../db/workouts.js'
import { getDb } from '../db/index.js'
import * as AppRoshiWorkout from '@roshi/common/src/lexicon/app/roshi/workout.defs.js'

const router = Router()

const COLLECTION = 'app.roshi.workout'

router.post('/api/webhook', async (req, res) => {
  // Verify request is from our TAP server
  if (config.tap.adminPassword) {
    const authHeader = req.headers.authorization
    if (!authHeader) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
    try {
      assureAdminAuth(config.tap.adminPassword, authHeader)
    } catch {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
  }

  try {
    const evt = parseTapEvent(req.body)

    // Handle identity events
    if (evt.type === 'identity') {
      const db = getDb()
      if (evt.status === 'deleted') {
        await db.query('DELETE FROM account WHERE did = $1', [evt.did])
      } else {
        await db.query(
          `INSERT INTO account (did, handle, active) VALUES ($1, $2, $3)
           ON CONFLICT (did) DO UPDATE SET handle = $2, active = $3`,
          [evt.did, evt.handle, evt.isActive],
        )
      }
    }

    // Handle record events
    if (evt.type === 'record' && evt.collection === COLLECTION) {
      const uri = AtUri.make(evt.did, evt.collection, evt.rkey).toString()

      if (evt.action === 'create' || evt.action === 'update') {
        // Validate against lexicon schema
        let record: AppRoshiWorkout.Main
        try {
          record = AppRoshiWorkout.$parse(evt.record)
        } catch {
          res.json({ success: false, error: 'Invalid record' })
          return
        }

        await upsertWorkout({
          uri,
          authorDid: evt.did,
          activityType: record.activityType,
          title: record.title,
          notes: record.notes,
          details: record.details as Record<string, unknown>,
          createdAt: record.createdAt,
        })
      } else if (evt.action === 'delete') {
        await deleteWorkout(uri)
      }
    }

    res.json({ success: true })
  } catch (err) {
    console.error('Webhook error:', err)
    res.status(500).json({ success: false })
  }
})

export default router
