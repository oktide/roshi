import pg from 'pg'
import { config } from '../config.js'

let pool: pg.Pool | null = null

export function getDb(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: config.db.url })
  }
  return pool
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
}
