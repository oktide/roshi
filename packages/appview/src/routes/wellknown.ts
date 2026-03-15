import { Router } from 'express'
import { JoseKey } from '@atproto/oauth-client-node'
import { config } from '../config.js'
import { getOAuthClient } from '../auth/client.js'

const router = Router()

router.get('/.well-known/jwks.json', async (_req, res) => {
  if (!config.privateKey) {
    res.json({ keys: [] })
    return
  }

  const key = await JoseKey.fromJWK(JSON.parse(config.privateKey))
  res.json({ keys: [key.publicJwk] })
})

router.get('/oauth-client-metadata.json', async (_req, res) => {
  const client = await getOAuthClient()
  res.json(client.clientMetadata)
})

export default router
