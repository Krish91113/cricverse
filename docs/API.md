# CricVerse REST API Reference

Base URL: `http://localhost:4000` (configurable via `PORT`).

Protected routes accept either the `cricverse_token` HttpOnly cookie or `Authorization: Bearer <token>`.

## Health & Catalog

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Server health check |
| GET | `/games` | Public | List enabled games and default settings |
| GET | `/cricket-data/players` | Public | Search active curated cricketer database |
| GET | `/cricket-data/franchises` | Public | List 10 original fictional franchises |
| GET | `/leaderboard?game=all\|name-chain\|auction` | Public | Global leaderboard |

## Auth & Profile

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register new user (`email`, `password`, `displayName`, `avatar`) |
| POST | `/auth/login` | Public | Sign in and set session cookie + return JWT |
| POST | `/auth/logout` | Public | Clear session cookie |
| GET | `/users/me` | User | Get authenticated profile |
| PATCH | `/users/me` | User | Update `displayName` and/or `avatar` |
| GET | `/users/me/matches` | User | Fetch user's match history |

## Rooms

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/rooms` | User | Create private room (`gameKey`, optional `settings`) |
| POST | `/rooms/join` | User | Join room by 6-char `code` (rate-limited) |
| GET | `/rooms/code/:code` | User | Look up room by code |
| GET | `/rooms/:roomId` | User | Get room state |
| PATCH | `/rooms/:roomId/settings` | Host | Update game settings before start |
| POST | `/rooms/:roomId/ready` | Member | Toggle ready status |
| POST | `/rooms/:roomId/franchise` | Member | Select unique franchise (Auction) |
| POST | `/rooms/:roomId/lock` | Host | Lock/unlock lobby |
| POST | `/rooms/:roomId/leave` | Member | Leave waiting room or mark disconnected |
| POST | `/rooms/:roomId/start` | Host | Validate lobby & launch authoritative match |
| POST | `/rooms/:roomId/rematch` | Member | Create rematch room with same participants & settings |

## Matches

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/matches/:matchId` | Participant | Fetch authoritative match snapshot |
| POST | `/matches/:matchId/leave` | Participant | Mark disconnected |
| POST | `/matches/:matchId/cancel` | Host | Cancel active match |
| POST | `/matches/:matchId/playing-xi` | Participant | Submit Playing XI, Captain & Impact Player (REST fallback) |

## Admin (`role === ADMIN`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/metrics` | Platform overview counters |
| GET | `/admin/players` | List all cricket players (active & inactive) |
| POST | `/admin/players` | Create canonical cricketer record + aliases |
| PATCH | `/admin/players/:playerId` | Update player fields or active flag |
| POST | `/admin/players/:playerId/aliases` | Add normalized alias |
| POST | `/admin/players/import-csv` | Bulk import validated CSV players |
| GET | `/admin/users` | List user accounts |
| PATCH | `/admin/users/:userId/disabled` | Disable/enable abusive account |
| GET | `/admin/games` | List games |
| PATCH | `/admin/games/:gameId/enabled` | Enable/disable game |
| GET | `/admin/matches` | Recent matches summary |
| GET | `/admin/matches/:matchId/events` | Ordered event log inspector |
