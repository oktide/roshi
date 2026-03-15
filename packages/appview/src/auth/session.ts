import type { Request } from 'express'
import type { OAuthSession } from '@atproto/oauth-client-node'
import { getOAuthClient } from './client.js'

export async function getSession(req: Request): Promise<OAuthSession | null> {
  const did = getDid(req)
  if (!did) return null

  try {
    const client = await getOAuthClient()
    return await client.restore(did)
  } catch {
    return null
  }
}

export function getDid(req: Request): string | null {
  return (req.cookies?.did as string) ?? null
}
