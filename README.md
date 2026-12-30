# CricVerse

**CricVerse** is a browser-based, real-time multiplayer cricket gaming platform built from the [Cricket Arena FRD](./cricket-arena-frd.md). Friends create private rooms, share a room code or invite link, and compete in server-authoritative cricket games with zero paid subscriptions or paid APIs required.

## Included Games

1. **Cricket Name Chain** — Turn-based Antakshari-style cricket battle with canonical player normalization, alias resolution, duplicate prevention by canonical ID, server-locked turn deadlines, streak/speed bonuses, and **Lives**, **Survival**, and **Points** modes.
2. **IPL Auction Arena** — Live multiplayer franchise auction simulator featuring **10 original fictional franchises**, virtual ₹130 Cr purse (integer lakhs arithmetic), dynamic bid increments, purse protection reserves, overseas/squad caps, accelerated round for unsold players, pause/resume, **Playing XI selection** (≥1 WK, ≥5 bowling options, ≤4 overseas, Captain & Impact Player), and deterministic **100-point squad scoring**.

## Architecture

TypeScript-first modular monolith using npm workspaces:

```text
cricverse/
├── apps/
│   ├── web/                  # Next.js 15 App Router, React 19, Tailwind CSS, Socket.IO client
│   └── api/                  # NestJS 11, Socket.IO Gateway, Prisma ORM, Zod validation
├── packages/
│   ├── shared-types/         # Shared DTOs, match snapshots, Socket.IO event types
│   ├── game-rules/           # Pure, UI-independent rules + curated seed data + Vitest suite
│   └── config/               # Shared TypeScript configuration
├── docs/
│   ├── FRD.md                # CricVerse FRD alignment summary
│   ├── API.md                # REST API contract
│   ├── SOCKET_EVENTS.md      # Socket.IO event reference
│   └── DATA_MODEL.md         # Logical & relational schema reference
└── docker-compose.yml        # PostgreSQL 16 (+ optional Redis 7 "scaling" profile)
```

## Quick Start (Zero-Setup Local Dev)

Local development defaults to **SQLite via Prisma** so you can run the entire platform immediately without installing PostgreSQL or Docker.

```bash
# 1. Install workspace dependencies
npm install

# 2. Build shared packages
npm run build:packages

# 3. Generate Prisma client, push schema, and seed players/games/dev users
npm run db:setup

# 4. Run API (port 4000) in terminal 1
npm run dev:api

# 5. Run Web (port 3000) in terminal 2
npm run dev:web
```

Open `http://localhost:3000`.

### Seeded Local Dev Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@cricverse.local` | `Admin@123` |
| Player | `aarav@cricverse.local` | `Player@123` |
| Player | `maya@cricverse.local` | `Player@123` |
| Player | `rohan@cricverse.local` | `Player@123` |

*(Change `JWT_SECRET` and remove dev accounts before any public deployment.)*

## Switching to PostgreSQL (Docker Compose / Production)

```bash
docker compose up -d postgres
# Set DATABASE_URL="postgresql://cricverse:cricverse@localhost:5432/cricverse?schema=public" in apps/api/.env
npx --workspace=@cricverse/api prisma db push --schema=prisma/schema.postgresql.prisma
npx --workspace=@cricverse/api prisma generate --schema=prisma/schema.postgresql.prisma
npm run db:seed
```

For multi-instance scaling later, start the optional Redis profile (`docker compose --profile scaling up -d`).

## Pages & Routes

- `/` — Editorial landing page with interactive 3D cricket sphere (`HeroCricketScene`) and live database stats
- `/games` — Game discovery with search, category & difficulty filters (2 live, 4 roadmap previews)
- `/dashboard` — Player HQ with level/XP progression, win streak, recent activity & quick deploy
- `/lobby`, `/rooms/create`, `/rooms/join`, `/rooms/[roomId]` — Private invite-code rooms, ready sync, host controls & franchise selector
- `/matches/[matchId]` — Live Cricket Name Chain, IPL Auction Arena (+ Playing XI builder) & Match Results with 3D trophy
- `/leaderboard`, `/profile`, `/tournaments`, `/community`, `/admin`, `/auth`

## Testing & Verification

```bash
npm run test          # Runs pure game-rules tests + API unit tests
npm run typecheck     # Type-checks shared packages, API, and Web
npm run build         # Production build of all packages and apps
```

## Documentation

- [FRD Alignment](./docs/FRD.md)
- [REST API Reference](./docs/API.md)
- [Socket.IO Events](./docs/SOCKET_EVENTS.md)
- [Data Model](./docs/DATA_MODEL.md)
