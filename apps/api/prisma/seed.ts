import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  compactPlayerKey,
  DEFAULT_AUCTION_SETTINGS,
  DEFAULT_NAME_CHAIN_SETTINGS,
  extractEndingLetter,
  extractStartingLetter,
  normalizePlayerName,
  SEED_CRICKET_PLAYERS,
} from '@cricverse/game-rules';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/auth/password.util';

const prisma = new PrismaClient();

interface RegistryEntry {
  id: string;
  n: string; // canonical display name
  a: string[]; // unambiguous aliases
}

interface RegistryFile {
  source: string;
  players: RegistryEntry[];
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

async function main() {
  const startedAt = Date.now();
  console.log('Seeding CricVerse database...');

  // 1. Seed Games
  await prisma.game.upsert({
    where: { key: 'name-chain' },
    update: {
      name: 'Cricket Name Chain',
      description:
        'Fast-paced Antakshari-style cricket battle across 19,000+ world cricketers with smart spelling tolerance and alias checks.',
      minPlayers: 2,
      maxPlayers: 10,
      defaultSettingsJson: JSON.stringify(DEFAULT_NAME_CHAIN_SETTINGS),
    },
    create: {
      key: 'name-chain',
      name: 'Cricket Name Chain',
      description:
        'Fast-paced Antakshari-style cricket battle across 19,000+ world cricketers with smart spelling tolerance and alias checks.',
      minPlayers: 2,
      maxPlayers: 10,
      enabled: true,
      defaultSettingsJson: JSON.stringify(DEFAULT_NAME_CHAIN_SETTINGS),
    },
  });

  await prisma.game.upsert({
    where: { key: 'auction' },
    update: {
      name: 'IPL Auction Arena',
      description:
        'Live multiplayer franchise auction simulator. Manage a ₹130 Cr virtual purse, outbid rivals, pick your Playing XI, and score out of 100.',
      minPlayers: 2,
      maxPlayers: 10,
      defaultSettingsJson: JSON.stringify(DEFAULT_AUCTION_SETTINGS),
    },
    create: {
      key: 'auction',
      name: 'IPL Auction Arena',
      description:
        'Live multiplayer franchise auction simulator. Manage a ₹130 Cr virtual purse, outbid rivals, pick your Playing XI, and score out of 100.',
      minPlayers: 2,
      maxPlayers: 10,
      enabled: true,
      defaultSettingsJson: JSON.stringify(DEFAULT_AUCTION_SETTINGS),
    },
  });

  // 2. Seed Curated Auction & Star Players FIRST (preserves exact ratings/roles/base prices)
  const normToPlayerId = new Map<string, string>();
  const compactToPlayerId = new Map<string, string>();
  const aliasNormSet = new Set<string>();

  for (const item of SEED_CRICKET_PLAYERS) {
    const normalizedName = normalizePlayerName(item.canonicalName);
    const startingLetter = extractStartingLetter(item.canonicalName);
    const endingLetter = extractEndingLetter(item.canonicalName);

    const player = await prisma.cricketPlayer.upsert({
      where: { normalizedName },
      update: {
        canonicalName: item.canonicalName,
        startingLetter,
        endingLetter,
        country: item.country,
        isOverseas: item.isOverseas,
        role: item.role,
        battingStyle: item.battingStyle,
        bowlingStyle: item.bowlingStyle,
        rating: item.rating,
        leadership: item.leadership,
        basePriceLakhs: item.basePriceLakhs,
        auctionSet: item.auctionSet,
        isLegend: Boolean(item.isLegend),
        isUncapped: Boolean(item.isUncapped),
        recentForm: item.recentForm ?? null,
        dataSource: item.dataSource ?? 'cricverse-curated-seed-v1',
      },
      create: {
        canonicalName: item.canonicalName,
        normalizedName,
        startingLetter,
        endingLetter,
        country: item.country,
        isOverseas: item.isOverseas,
        role: item.role,
        battingStyle: item.battingStyle,
        bowlingStyle: item.bowlingStyle,
        rating: item.rating,
        leadership: item.leadership,
        basePriceLakhs: item.basePriceLakhs,
        auctionSet: item.auctionSet,
        isLegend: Boolean(item.isLegend),
        isUncapped: Boolean(item.isUncapped),
        recentForm: item.recentForm ?? null,
        dataSource: item.dataSource ?? 'cricverse-curated-seed-v1',
        active: true,
      },
    });

    normToPlayerId.set(normalizedName, player.id);
    compactToPlayerId.set(compactPlayerKey(item.canonicalName), player.id);

    for (const rawAlias of item.aliases ?? []) {
      const normalizedAlias = normalizePlayerName(rawAlias);
      if (!normalizedAlias || normalizedAlias === normalizedName) continue;
      const existing = await prisma.playerAlias.findUnique({ where: { normalizedAlias } });
      if (!existing) {
        await prisma.playerAlias.create({
          data: {
            cricketPlayerId: player.id,
            alias: rawAlias.trim(),
            normalizedAlias,
            compactAlias: compactPlayerKey(rawAlias),
          },
        });
      }
      aliasNormSet.add(normalizedAlias);
      compactToPlayerId.set(compactPlayerKey(rawAlias), player.id);
    }
  }

  // Load any previously existing DB rows so re-seeding is blazing fast and idempotent
  const existingPlayers = await prisma.cricketPlayer.findMany({
    select: { id: true, normalizedName: true },
  });
  for (const p of existingPlayers) {
    normToPlayerId.set(p.normalizedName, p.id);
  }
  const existingAliases = await prisma.playerAlias.findMany({
    select: { normalizedAlias: true },
  });
  for (const a of existingAliases) {
    aliasNormSet.add(a.normalizedAlias);
  }

  // 3. Seed Full World Player Registry (Cricsheet open register — men, women, international, franchise leagues)
  const registryPath = resolve(__dirname, 'data', 'world-players-registry.json');
  const registry = JSON.parse(readFileSync(registryPath, 'utf8')) as RegistryFile;

  const newPlayersToInsert: Array<{
    canonicalName: string;
    normalizedName: string;
    startingLetter: string;
    endingLetter: string;
    country: string;
    isOverseas: boolean;
    role: string;
    battingStyle: string;
    bowlingStyle: string;
    rating: number;
    leadership: number;
    basePriceLakhs: number;
    auctionSet: string;
    isLegend: boolean;
    isUncapped: boolean;
    dataSource: string;
    active: boolean;
  }> = [];

  const pendingAliases: Array<{
    targetNorm: string;
    alias: string;
    normalizedAlias: string;
    compactAlias: string;
    existingPlayerId?: string;
  }> = [];

  for (const entry of registry.players) {
    const canonNorm = normalizePlayerName(entry.n);
    const canonCompact = compactPlayerKey(entry.n);
    const startL = extractStartingLetter(entry.n);
    const endL = extractEndingLetter(entry.n);
    if (!canonNorm || !startL || !endL) continue;

    // Check if this registry player matches an already-seeded curated player
    // (by exact normalized name or exact compact key like "MS Dhoni" === "M S Dhoni").
    const existingId =
      normToPlayerId.get(canonNorm) ?? compactToPlayerId.get(canonCompact);

    if (existingId) {
      // Attach any new unambiguous aliases to the existing curated record without duplicating the player
      for (const rawAlias of entry.a) {
        const aNorm = normalizePlayerName(rawAlias);
        if (!aNorm || aNorm === canonNorm || aliasNormSet.has(aNorm) || normToPlayerId.has(aNorm)) {
          continue;
        }
        aliasNormSet.add(aNorm);
        pendingAliases.push({
          targetNorm: canonNorm,
          existingPlayerId: existingId,
          alias: rawAlias.trim(),
          normalizedAlias: aNorm,
          compactAlias: compactPlayerKey(rawAlias),
        });
      }
      continue;
    }

    // Avoid adding a duplicate if an alias from this entry matches a curated player (e.g. Pat Cummins)
    const curatedAliasOwner = entry.a
      .map((a) => compactToPlayerId.get(compactPlayerKey(a)))
      .find(Boolean);
    if (curatedAliasOwner && entry.a.some((a) => normToPlayerId.has(normalizePlayerName(a)))) {
      // Skip only if this is the exact same player represented differently; still keep genuinely distinct names
      const hasExactCurated = entry.a.some(
        (a) => normToPlayerId.get(normalizePlayerName(a)) && a.split(' ').length >= 2,
      );
      if (hasExactCurated && entry.n.toLowerCase().includes('cummins')) {
        continue;
      }
    }

    // Mark as queued so duplicate normalized names inside the registry cannot collide
    normToPlayerId.set(canonNorm, 'PENDING');
    newPlayersToInsert.push({
      canonicalName: entry.n.trim(),
      normalizedName: canonNorm,
      startingLetter: startL,
      endingLetter: endL,
      country: 'International / Franchise',
      isOverseas: false,
      role: 'ALL_ROUNDER',
      battingStyle: 'Unknown',
      bowlingStyle: 'Unknown',
      rating: 70,
      leadership: 55,
      basePriceLakhs: 30,
      auctionSet: 'NAME_CHAIN_POOL',
      isLegend: false,
      isUncapped: false,
      dataSource: registry.source,
      active: true,
    });

    for (const rawAlias of entry.a) {
      const aNorm = normalizePlayerName(rawAlias);
      if (!aNorm || aNorm === canonNorm || aliasNormSet.has(aNorm)) continue;
      aliasNormSet.add(aNorm);
      pendingAliases.push({
        targetNorm: canonNorm,
        alias: rawAlias.trim(),
        normalizedAlias: aNorm,
        compactAlias: compactPlayerKey(rawAlias),
      });
    }
  }

  // Batch-insert new world players (SQLite handles chunks of 400 effortlessly & fast)
  for (const batch of chunk(newPlayersToInsert, 400)) {
    await prisma.cricketPlayer.createMany({ data: batch });
  }

  // Re-fetch IDs for newly inserted players
  const allDbPlayers = await prisma.cricketPlayer.findMany({
    select: { id: true, normalizedName: true },
  });
  const finalNormToId = new Map<string, string>();
  for (const p of allDbPlayers) {
    finalNormToId.set(p.normalizedName, p.id);
  }

  const aliasesToInsert = pendingAliases
    .map((pa) => {
      const cricketPlayerId = pa.existingPlayerId ?? finalNormToId.get(pa.targetNorm);
      if (!cricketPlayerId) return null;
      return {
        cricketPlayerId,
        alias: pa.alias,
        normalizedAlias: pa.normalizedAlias,
        compactAlias: pa.compactAlias,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  for (const batch of chunk(aliasesToInsert, 400)) {
    await prisma.playerAlias.createMany({ data: batch });
  }

  // 4. Seed local dev accounts ONLY when explicitly enabled for non-production environments
  const shouldSeedDemoUsers =
    process.env.SKIP_DEMO_USERS !== 'true' && process.env.NODE_ENV !== 'production';

  if (shouldSeedDemoUsers) {
    const devAccounts = [
      {
        email: 'admin@cricverse.local',
        password: 'Admin@123',
        displayName: 'CricVerse Admin',
        avatar: 'trophy',
        role: 'ADMIN',
      },
      {
        email: 'aarav@cricverse.local',
        password: 'Player@123',
        displayName: 'Aarav',
        avatar: 'cricket-ball',
        role: 'USER',
      },
      {
        email: 'maya@cricverse.local',
        password: 'Player@123',
        displayName: 'Maya',
        avatar: 'bat',
        role: 'USER',
      },
      {
        email: 'rohan@cricverse.local',
        password: 'Player@123',
        displayName: 'Rohan',
        avatar: 'stumps',
        role: 'USER',
      },
    ];

    for (const acc of devAccounts) {
      const existing = await prisma.user.findUnique({ where: { email: acc.email } });
      if (!existing) {
        await prisma.user.create({
          data: {
            email: acc.email,
            passwordHash: hashPassword(acc.password),
            displayName: acc.displayName,
            avatar: acc.avatar,
            role: acc.role,
          },
        });
      }
    }
  } else {
    console.log('Skipping demo/dev user accounts (production-safe mode).');
  }

  const [totalPlayers, totalAliases] = await Promise.all([
    prisma.cricketPlayer.count({ where: { active: true } }),
    prisma.playerAlias.count(),
  ]);

  console.log(
    `Seed complete in ${((Date.now() - startedAt) / 1000).toFixed(1)}s: ` +
      `${newPlayersToInsert.length} new world players inserted, ${aliasesToInsert.length} new aliases inserted. ` +
      `Totals in DB: ${totalPlayers} active players, ${totalAliases} aliases.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
