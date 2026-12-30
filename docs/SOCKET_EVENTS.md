# CricVerse Socket.IO Events

All Socket.IO connections authenticate on handshake via `auth.token` (JWT) or the `cricverse_token` cookie. Unauthenticated sockets are disconnected immediately.

## Client → Server

| Event | Payload | Purpose |
|---|---|---|
| `room:join` | `{ roomId?, code? }` | Join or rejoin a room; returns `RoomView` ack |
| `room:leave` | `{ roomId }` | Leave room |
| `room:ready` | `{ roomId, isReady }` | Toggle ready status |
| `room:select-franchise` | `{ roomId, franchiseKey }` | Claim unique franchise (Auction) |
| `room:update-settings` | `{ roomId, settings }` | Host updates room rules |
| `room:lock` | `{ roomId, locked }` | Host locks/unlocks room |
| `room:kick` | `{ roomId, targetUserId }` | Host removes player from lobby |
| `match:start` | `{ roomId }` | Host starts match |
| `match:request-snapshot` | `{ matchId }` | Reconnect & pull authoritative match snapshot |
| `match:submit-answer` | `{ matchId, answer, idempotencyKey }` | Submit cricketer answer (Name Chain) |
| `match:pause` | `{ matchId, paused }` | Host pause/resume (Auction) |
| `match:cancel` | `{ matchId }` | Host cancels match |
| `auction:place-bid` | `{ matchId, lotId, amountLakhs, idempotencyKey }` | Place validated bid (Auction) |
| `auction:skip-lot` | `{ matchId, lotId }` | Host settles current lot immediately |
| `auction:finish-bidding` | `{ matchId }` | Host transitions auction to Playing XI phase |
| `auction:submit-xi` | `{ matchId, playingXIIds, captainId, impactPlayerId? }` | Submit Playing XI for 100-pt scoring |

## Server → Client

| Event | Payload Summary |
|---|---|
| `room:state` | Full `RoomView` snapshot |
| `room:player-joined` | `{ roomId, userId, displayName }` |
| `room:player-left` | `{ roomId, userId, displayName }` |
| `room:player-ready` | `{ roomId, userId, isReady }` |
| `room:kicked` | `{ roomId, reason }` |
| `room:presence` | `{ roomId, userId, status }` |
| `match:started` | `{ roomId, matchId, gameKey }` |
| `match:state` | Full `NameChainSnapshot` or `AuctionSnapshot` |
| `match:turn-started` | Turn metadata + server deadline + `serverNow` |
| `match:answer-result` | Accepted/rejected feedback, points delta, suggestions |
| `match:player-eliminated` | Eliminated player notification |
| `match:completed` | Final `MatchResultSummary` |
| `auction:bid-updated` | New top bid, next min bid, reset deadline, activity entry |
| `auction:player-sold` | Winner franchise + sale price |
| `auction:player-unsold` | Unsold player notice |
| `system:error` | `{ code, message, event? }` |
