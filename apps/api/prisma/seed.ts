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

async function main() {
  console.log('Seeding CricVerse database...');

  // 1. Seed Games
  await prisma.game.upsert({
    where: { key: 'name-chain' },
    update: {
      name: 'Cricket Name Chain',
      description:
        'Fast-paced Antakshari-style cricket battle. Name real cricketers starting with the last letter of the previous accepted name.',
      minPlayers: 2,
      maxPlayers: 10,
      defaultSettingsJson: JSON.stringify(DEFAULT_NAME_CHAIN_SETTINGS),
    },
    create: {
      key: 'name-chain',
      name: 'Cricket Name Chain',
      description:
        'Fast-paced Antakshari-style cricket battle. Name real cricketers starting with the last letter of the previous accepted name.',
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

  // 2. Seed Cricket Players & Aliases
  let seededPlayers = 0;
  let seededAliases = 0;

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
    seededPlayers += 1;

    for (const rawAlias of item.aliases ?? []) {
      const normalizedAlias = normalizePlayerName(rawAlias);
      if (!normalizedAlias || normalizedAlias === normalizedName) continue;

      const existing = await prisma.playerAlias.findUnique({
        where: { normalizedAlias },
      });
      if (!existing) {
        await prisma.playerAlias.create({
          data: {
            cricketPlayerId: player.id,
            alias: rawAlias.trim(),
            normalizedAlias,
            compactAlias: compactPlayerKey(rawAlias),
          },
        });
        seededAliases += 1;
      }
    }
  }

  // 3. Seed local dev accounts (idempotent)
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

  console.log(
    `Seed complete: ${seededPlayers} cricket players, ${seededAliases} new aliases, 2 games, ${devAccounts.length} dev accounts checked.`,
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
