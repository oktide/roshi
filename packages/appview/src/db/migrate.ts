import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDb, closeDb } from './index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function migrate() {
  const db = getDb()

  // Create migrations tracking table
  await db.query(`
    CREATE TABLE IF NOT EXISTS migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  // Read migration files
  const migrationsDir = path.join(__dirname, 'migrations')
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort()

  for (const file of files) {
    const { rows } = await db.query('SELECT 1 FROM migrations WHERE name = $1', [file])
    if (rows.length > 0) {
      console.log(`Skipping ${file} (already applied)`)
      continue
    }

    console.log(`Applying ${file}...`)
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8')
    await db.query(sql)
    await db.query('INSERT INTO migrations (name) VALUES ($1)', [file])
    console.log(`Applied ${file}`)
  }

  await closeDb()
  console.log('Migrations complete.')
}

migrate().catch((err) => {
  console.error('Migration failed:', err)
  process.exit(1)
})
