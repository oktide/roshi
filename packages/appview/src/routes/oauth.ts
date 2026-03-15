import { Router } from 'express'
import { randomBytes } from 'crypto'
import { getOAuthClient, SCOPE } from '../auth/client.js'
import { config } from '../config.js'

const router = Router()

// One-time codes to bridge the 127.0.0.1 → localhost cookie domain gap
const pendingCodes = new Map<string, string>() // code → did

router.post('/oauth/login', async (req, res) => {
  try {
    const { handle } = req.body
    if (!handle || typeof handle !== 'string') {
      res.status(400).json({ error: 'Handle is required' })
      return
    }

    const client = await getOAuthClient()
    const authUrl = await client.authorize(handle.replace(/^@/, ''), { scope: SCOPE })

    res.json({ redirectUrl: authUrl.toString() })
  } catch (err) {
    console.error('OAuth login error:', err)
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Login failed',
    })
  }
})

router.get('/oauth/callback', async (req, res) => {
  try {
    const client = await getOAuthClient()
    const params = new URLSearchParams(req.url.split('?')[1] || '')
    const { session } = await client.callback(params)

    // Can't set cookie here — we're on 127.0.0.1 but the app runs on localhost.
    // Bounce through localhost:port/oauth/finalize with a one-time code instead.
    const code = randomBytes(16).toString('hex')
    pendingCodes.set(code, session.did)
    setTimeout(() => pendingCodes.delete(code), 60_000) // expire after 1 min

    res.redirect(`http://localhost:${config.port}/oauth/finalize?code=${code}`)
  } catch (err) {
    console.error('OAuth callback error:', err)
    res.redirect('http://localhost:3000/?error=login_failed')
  }
})

router.get('/oauth/finalize', (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code : ''
  const did = pendingCodes.get(code)

  if (!did) {
    res.redirect('http://localhost:3000/?error=login_failed')
    return
  }

  pendingCodes.delete(code)

  res.cookie('did', did, {
    httpOnly: true,
    secure: config.publicUrl.startsWith('https'),
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
    path: '/',
  })

  res.redirect('http://localhost:3000/')
})

router.post('/oauth/logout', async (req, res) => {
  try {
    const did = req.cookies?.did
    if (did) {
      const client = await getOAuthClient()
      await client.revoke(did)
    }
  } catch (err) {
    console.error('Logout error:', err)
  }

  res.clearCookie('did', { path: '/' })
  res.json({ success: true })
})

router.get('/oauth/session', async (req, res) => {
  const did = req.cookies?.did
  if (!did) {
    res.json({ authenticated: false })
    return
  }

  try {
    const client = await getOAuthClient()
    await client.restore(did)
    res.json({ authenticated: true, did })
  } catch {
    res.clearCookie('did', { path: '/' })
    res.json({ authenticated: false })
  }
})

export default router
