# CricVerse Cricket Player Data Attribution

`world-players-registry.json` is built from the open **Cricsheet People Register** (`people.csv` and `names.csv`):
- Source: https://cricsheet.org/register/
- Content: Unique international (men's & women's, historic & current), franchise league (IPL, WPL, BBL, WBBL, PSL, CPL, SA20, ILT20, MLC, LPL, BPL, The Hundred, T20 Blast, etc.), and domestic/associate cricketers with unambiguous alternate names.
- Rebuild script: `apps/api/prisma/data/build_registry.py`
- Curated auction ratings, roles, leadership scores, base prices, and popular nicknames live in `packages/game-rules/src/seed-players.ts` (`dataSource: "cricverse-curated-seed-v1"`).

No website scraping or copyrighted player photographs are used.
