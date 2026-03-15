import {
  JoseKey,
  Keyset,
  NodeOAuthClient,
  buildAtprotoLoopbackClientMetadata,
} from '@atproto/oauth-client-node'
import type {
  NodeSavedSession,
  NodeSavedState,
  OAuthClientMetadataInput,
} from '@atproto/oauth-client-node'
import { config } from '../config.js'
import { getDb } from '../db/index.js'

export const SCOPE = 'atproto repo:app.roshi.workout'

let client: NodeOAuthClient | null = null

function getClientMetadata(): OAuthClientMetadataInput {
  if (config.publicUrl !== 'http://localhost:3001') {
    return {
      client_id: `${config.publicUrl}/oauth-client-metadata.json`,
      client_name: 'Roshi',
      client_uri: config.publicUrl,
      redirect_uris: [`${config.publicUrl}/oauth/callback`],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      scope: SCOPE,
      token_endpoint_auth_method: 'private_key_jwt' as const,
      token_endpoint_auth_signing_alg: 'ES256' as const,
      jwks_uri: `${config.publicUrl}/.well-known/jwks.json`,
      dpop_bound_access_tokens: true,
    }
  }

  return buildAtprotoLoopbackClientMetadata({
    scope: SCOPE,
    redirect_uris: [`http://127.0.0.1:${config.port}/oauth/callback`],
  })
}

async function getKeyset(): Promise<Keyset | undefined> {
  if (config.privateKey) {
    return new Keyset([await JoseKey.fromJWK(JSON.parse(config.privateKey))])
  }
  return undefined
}

// Simple in-process lock to prevent concurrent token refreshes per DID
const locks = new Map<string, Promise<void>>()

function requestLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve()
  let release!: () => void
  const next = new Promise<void>((resolve) => { release = resolve })
  locks.set(key, next)
  return prev.then(fn).finally(() => {
    release()
    if (locks.get(key) === next) locks.delete(key)
  })
}

export async function getOAuthClient(): Promise<NodeOAuthClient> {
  if (client) return client

  client = new NodeOAuthClient({
    clientMetadata: getClientMetadata(),
    keyset: await getKeyset(),
    requestLock,
    stateStore: {
      async get(key: string): Promise<NodeSavedState | undefined> {
        const db = getDb()
        const { rows } = await db.query(
          'SELECT value FROM auth_state WHERE key = $1',
          [key],
        )
        return rows[0] ? JSON.parse(rows[0].value) : undefined
      },
      async set(key: string, value: NodeSavedState): Promise<void> {
        const db = getDb()
        const json = JSON.stringify(value)
        await db.query(
          `INSERT INTO auth_state (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = $2`,
          [key, json],
        )
      },
      async del(key: string): Promise<void> {
        const db = getDb()
        await db.query('DELETE FROM auth_state WHERE key = $1', [key])
      },
    },
    sessionStore: {
      async get(key: string): Promise<NodeSavedSession | undefined> {
        const db = getDb()
        const { rows } = await db.query(
          'SELECT value FROM auth_session WHERE key = $1',
          [key],
        )
        return rows[0] ? JSON.parse(rows[0].value) : undefined
      },
      async set(key: string, value: NodeSavedSession): Promise<void> {
        const db = getDb()
        const json = JSON.stringify(value)
        await db.query(
          `INSERT INTO auth_session (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = $2`,
          [key, json],
        )
      },
      async del(key: string): Promise<void> {
        const db = getDb()
        await db.query('DELETE FROM auth_session WHERE key = $1', [key])
      },
    },
  })

  return client
}
