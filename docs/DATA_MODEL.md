# CricVerse Data Model

Schemas live in:
- Local SQLite default: `apps/api/prisma/schema.prisma`
- PostgreSQL (Docker / production): `apps/api/prisma/schema.postgresql.prisma`

## Key Entities & Database Constraints

| Entity | Key Constraints & Purpose |
|---|---|
| `User` | Unique `email`, scrypt `passwordHash`, `role` (`USER` \| `ADMIN`), `disabled` flag |
| `Game` | Unique `key` (`name-chain`, `auction`), `enabled`, `defaultSettingsJson` |
| `Room` | Unique `code`, `status`, `locked`, `settingsJson`, `expiresAt`, `activeMatchId` |
| `RoomPlayer` | `@@unique([roomId, userId])`, `@@unique([roomId, seat])`, `franchiseKey` |
| `Match` | `status` lifecycle, `rulesSnapshotJson`, `stateSnapshotJson` for recovery/resume |
| `MatchPlayer` | `@@unique([matchId, userId])`, `finalScore`, `rank`, `outcome`, `statsJson` |
| `GameEvent` | `@@unique([matchId, sequence])`, `@@unique([matchId, idempotencyKey])` |
| `ScoreEvent` | `@@unique([matchId, idempotencyKey])` — prevents duplicate score application |
| `CricketPlayer` | Unique `normalizedName`, `startingLetter`, `endingLetter`, rating, leadership, base price (lakhs), `auctionSet` |
| `PlayerAlias` | Unique `normalizedAlias`, `compactAlias`, FK to canonical `CricketPlayer` |
| `NameChainSubmission` | `@@unique([matchId, idempotencyKey])`, canonical `cricketPlayerId`, `accepted`, `reason` |
| `UsedPlayer` | `@@unique([matchId, cricketPlayerId])` — duplicate prevention by canonical ID |
| `AuctionTeam` | `@@unique([matchId, userId])`, `@@unique([matchId, franchiseKey])`, purse in integer lakhs, Playing XI JSON |
| `AuctionLot` | Randomized lot queue, `isAccelerated`, `status` (`PENDING` \| `ACTIVE` \| `SOLD` \| `UNSOLD`) |
| `AuctionBid` | `@@unique([matchId, idempotencyKey])`, indexed by `[lotId, amountLakhs]` |
| `SquadPlayer` | `@@unique([matchId, cricketPlayerId])` — prevents double-selling a player in one auction |
| `MatchResult` | Unique `matchId`, `winnerUserId`, `resultPayloadJson` |
| `AuditLog` | Administrative action log |
