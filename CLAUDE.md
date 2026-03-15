# Roshi

A decentralized social fitness tracking app built on AT Protocol (ATProto). Users log workouts, track cardio, follow friends, and compete in challenges — all on an open, user-owned social graph.

---

## Project Overview

Roshi is an ATProto **AppView** that defines its own Lexicon namespace (`app.roshi.*`) and reads/writes records to users' Personal Data Servers (PDS). It is not a standalone silo — it is a first-class citizen of the ATProto network, meaning users bring their own identity and their data is portable.

### Core Features
- **Workout logging** — exercises, sets, reps, weight, notes
- **Cardio tracking** — runs, rides, swims with distance, duration, pace
- **Social feed** — follow users, like and comment on workouts
- **Challenges & leaderboards** — time-boxed community competitions

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (TypeScript) |
| Backend / AppView | Node.js (TypeScript) |
| ATProto SDK | `@atproto/api`, `@atproto/lex`, `@atproto/tap` |
| Database | PostgreSQL (AppView index) |
| Cache | Redis |
| Auth | ATProto OAuth (via `@atproto/oauth-client-node`) |
| Data Fetching | `@tanstack/react-query` |

> **Note:** All ATProto interaction uses the official TypeScript SDK from `bluesky-social/atproto`. Do not use the Go `indigo` library — this codebase is TypeScript throughout.

---

## Repository Structure

```
roshi/
├── lexicons/                  # Lexicon schema definitions (JSON)
│   └── app/roshi/
│       └── workout.json       # Single record type with union details
├── packages/
│   ├── appview/               # Backend AppView server (Express)
│   │   ├── src/
│   │   │   ├── routes/        # Express route handlers
│   │   │   ├── db/            # PostgreSQL queries (no ORM)
│   │   │   │   └── migrations/
│   │   │   └── auth/          # ATProto OAuth handling
│   │   ├── scripts/
│   │   │   └── gen-key.ts     # Generate ES256 private key
│   │   └── package.json
│   ├── web/                   # React frontend (Vite)
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── views/
│   │   │   └── hooks/         # Session & data hooks
│   │   └── package.json
│   └── common/                # Shared generated lexicon types
│       └── src/lexicon/       # Generated TS types (do not edit)
├── scripts/
│   └── lex-gen.sh             # Runs lexicon codegen
└── CLAUDE.md
```

---

## ATProto Architecture

### Key Concepts (read this before writing any ATProto code)

1. **PDS (Personal Data Server)** — where user records live. Roshi does not host user data; it reads from and writes to users' own PDS via the ATProto API.

2. **AppView** — Roshi's backend. It receives `app.roshi.*` record events via TAP webhooks, indexes them into PostgreSQL, and serves aggregated views (feeds, leaderboards) that would be too expensive to compute at query time.

3. **Lexicons** — Roshi's data schemas, defined in `lexicons/`. These are the source of truth. Always edit the JSON lexicon first, then regenerate TypeScript types. Never hand-edit generated files.

4. **NSID** — Roshi's namespace is `app.roshi`. All record types follow the pattern `app.roshi.<recordType>`.

5. **AT URIs** — records are addressed as `at://<did>/<collection>/<rkey>`. Always store and reference records by AT URI, never by internal database IDs.

6. **DID** — the user's decentralized identifier. This is the stable identity. Handles (e.g., `@alice.bsky.social`) can change; DIDs do not.

### Lexicon Codegen

After modifying any file in `lexicons/`, regenerate TypeScript types:

```bash
npm run lex-gen
```

This uses `@atproto/lex` (`lex build`) to generate types into `packages/common/src/lexicon/`. Never hand-edit generated files. Commit them.

### ATProto Record Writes (AppView)

Record writes go through the AppView server. The server uses the OAuth session to write to the user's PDS via `@atproto/lex` `Client`:

```typescript
import { Client } from '@atproto/lex'
import * as AppRoshiWorkout from '@roshi/common/src/lexicon/app/roshi/workout.defs.js'

const lexClient = new Client(session)
const result = await lexClient.create(AppRoshiWorkout.main, record)
```

The frontend calls AppView REST endpoints (e.g., `POST /api/workouts`), not PDS directly.

### TAP Event Indexing (AppView)

The AppView receives record events via TAP (Trusted App Protocol) webhooks at `POST /api/webhook`. TAP subscribes to the ATProto firehose and delivers `app.roshi.*` events:

```typescript
import { parseTapEvent, assureAdminAuth } from '@atproto/tap'

const evt = parseTapEvent(req.body)
if (evt.type === 'record' && evt.collection === 'app.roshi.workout') {
  if (evt.action === 'create' || evt.action === 'update') {
    await upsertWorkout(/* ... */)
  } else if (evt.action === 'delete') {
    await deleteWorkout(uri)
  }
}
```

---

## Data Model

### `app.roshi.workout`
A single workout session. Uses a union `details` field to support multiple activity types.

Key fields: `activityType` (enum: weightlifting, cardio, swimming, judo, bjj), `title` (optional), `notes` (optional), `details` (union), `createdAt`

#### Detail variants (union on `details.$type`):
- **`#weightliftingDetails`** — `exercises` array, each with `name`, `sets` (array of `{ reps, weightGrams, completed }`)
- **`#cardioDetails`** — `durationSeconds`, `distanceMeters?`, `paceSecondsPerKm?`
- **`#swimmingDetails`** — `durationSeconds`, `distanceMeters?`, `laps?`, `strokeStyle?`
- **`#martialArtsDetails`** — `durationSeconds`, `rounds?`, `techniqueNotes?`

Note: Weight is stored in **grams** (integer) since ATProto lexicons don't support floating-point types. Display as kg by dividing by 1000.

---

## Development Guidelines

### TypeScript

- Strict mode is enabled. No `any` types — use `unknown` and narrow properly.
- All ATProto record types must be validated against their Lexicon before writing. Use the generated validators.
- Use `zod` for runtime validation of API inputs. Lexicon validators handle ATProto record validation.

### Database

- Raw SQL via `pg` — no ORM. Queries live in `packages/appview/src/db/`.
- One file per logical domain (e.g., `workouts.ts`, `challenges.ts`).
- All queries must be parameterized. No string interpolation in SQL.
- The database is an **index**, not the source of truth. Records can always be re-indexed from the firehose. Design schema accordingly.

### API Design

- The AppView exposes XRPC endpoints under `app.roshi.*` query and procedure lexicons.
- Never expose raw database IDs in API responses. Use AT URIs.
- Pagination uses cursor-based patterns, not offset. Cursors are opaque strings (base64-encoded timestamps or TIDs).

### Error Handling

- ATProto API errors must be caught and handled explicitly. Network and auth errors are expected.
- Surface ATProto error codes to the frontend where meaningful (e.g., `InvalidToken` should trigger re-auth).
- Never swallow errors silently.

### Authentication

- Auth is handled via ATProto OAuth. Do not implement username/password auth.
- Session tokens are stored in memory only — never in `localStorage`.
- Refresh token logic is handled by the `@atproto/oauth-client` library. Do not implement manual refresh.

---

## Common Pitfalls

- **Never hardcode `bsky.social` as the PDS.** Users may be on any PDS. Always resolve the PDS from the user's DID document.
- **Lexicon changes are breaking changes.** If a field must change, add a new optional field and deprecate the old one. Do not remove fields from production lexicons.
- **AT URIs are not URLs.** Do not pass them to `fetch()` or link tags directly.
- **`createdAt` is set by the client, not the server.** It can be spoofed. Use it for display only; use the server's index timestamp for ordering where integrity matters.
- **TAP events may arrive out of order or be duplicated.** The indexer must be idempotent — use `ON CONFLICT DO UPDATE` in upsert queries.
- **Deletes must be handled.** When TAP delivers a `delete` event for an `app.roshi.*` record, remove it from the index.

---

## Running Locally

```bash
# Install dependencies
npm install

# Start PostgreSQL and Redis (Docker)
docker-compose up -d

# Run database migrations
npm run migrate -w packages/appview

# Generate lexicon types
npm run lex-gen

# Start AppView (port 3001)
npm run dev -w packages/appview

# Start frontend (port 3000)
npm run dev -w packages/web
```

The frontend proxies ATProto OAuth callbacks through the AppView. Both must be running locally.

---

## Useful References

- [ATProto Docs](https://atproto.com/docs)
- [Lexicon Spec](https://atproto.com/specs/lexicon)
- [ATProto TypeScript SDK](https://github.com/bluesky-social/atproto/tree/main/packages/api)
- [Bluesky Cookbook (example apps)](https://github.com/bluesky-social/cookbook)
- [Statusphere (reference AppView example)](https://github.com/bluesky-social/statusphere-example-app)
- [TAP (Trusted App Protocol)](https://github.com/bluesky-social/atproto/tree/main/packages/tap)
- [AT URI Scheme](https://atproto.com/specs/at-uri-scheme)
