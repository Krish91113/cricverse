# CricVerse — FRD Alignment Notes

The full original requirements baseline is preserved in [cricket-arena-frd.md](../cricket-arena-frd.md).

## Resolved Open Decisions (FRD §23)

| Decision | Choice in CricVerse v1.0 |
|---|---|
| Final platform name | **CricVerse** |
| Account requirement | Registered accounts required for rooms, match history, and leaderboard (scrypt password hashing + HS256 JWT HttpOnly cookie / Bearer token). |
| Name Chain ending-letter rule | Final ASCII alphabet `[A-Z]` of the normalized canonical full name (spaces/punctuation ignored). |
| Name Chain default mode | **Lives** (3 lives, invalid answer ends turn & applies penalty; Survival and Points also selectable). |
| Player dataset | 120+ curated real cricketers with rich alias lists, auction ratings, leadership ratings, and sets. Admin-manageable + CSV import. |
| Auction franchises | 10 original fictional franchises (Mumbai Mariners, Chennai Strikers, Bengaluru Blasters, Kolkata Chargers, Hyderabad Hawks, Delhi Dynamos, Jaipur Jaguars, Punjab Panthers, Gujarat Guardians, Lucknow Lancers). |
| Local database default | SQLite via Prisma (`schema.prisma`) for zero-setup local dev; PostgreSQL schema (`schema.postgresql.prisma`) + `docker-compose.yml` included for production. |
| AI auction bots | Out of scope for MVP (per FRD recommendation). |
| Virtual currency | Integer **lakhs** (`1 Cr = 100 L`) to avoid floating-point rounding bugs; virtual only, no real-money features. |
