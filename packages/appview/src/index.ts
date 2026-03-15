import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import { config } from './config.js'
import wellknownRouter from './routes/wellknown.js'
import oauthRouter from './routes/oauth.js'
import webhookRouter from './routes/webhook.js'
import workoutsRouter from './routes/workouts.js'

const app = express()

app.use(cors({ origin: 'http://localhost:3000', credentials: true }))
app.use(express.json())
app.use(cookieParser(config.cookieSecret))

// Routes
app.use(wellknownRouter)
app.use(oauthRouter)
app.use(webhookRouter)
app.use(workoutsRouter)

// Health check
app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Roshi AppView running on http://localhost:${config.port}`)
})
