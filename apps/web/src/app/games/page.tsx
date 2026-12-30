'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Gavel,
  Grid,
  HelpCircle,
  Link2,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { TiltCard } from '@/components/ui/TiltCard';
import { cn } from '@/lib/cn';

type CategoryFilter = 'ALL' | 'LIVE' | 'WORD' | 'STRATEGY' | 'TRIVIA';
type DifficultyFilter = 'ALL' | 'CASUAL' | 'COMPETITIVE' | 'EXPERT';

interface CatalogGame {
  id: string;
  title: string;
  category: Exclude<CategoryFilter, 'ALL'>[];
  difficulty: Exclude<DifficultyFilter, 'ALL'>;
  players: string;
  status: 'LIVE' | 'COMING_SOON';
  accent: 'lime' | 'gold' | 'blue';
  description: string;
  href?: string;
  glyph: string;
  icon: typeof Link2;
  tags: string[];
}

const GAME_CATALOG: CatalogGame[] = [
  {
    id: 'name-chain',
    title: 'CRICKET NAME CHAIN',
    category: ['LIVE', 'WORD'],
    difficulty: 'COMPETITIVE',
    players: '2–10 PLAYERS',
    status: 'LIVE',
    accent: 'lime',
    description:
      'Turn-based cricket Antakshari. Name real players starting with the final letter of the previous accepted name. Powered by alias normalization & canonical duplicate blocks.',
    href: '/rooms/create?game=name-chain',
    glyph: 'A → S',
    icon: Link2,
    tags: ['TURN-BASED', 'LIVES / SURVIVAL / POINTS', 'ALIAS CHECK'],
  },
  {
    id: 'auction',
    title: 'IPL AUCTION ARENA',
    category: ['LIVE', 'STRATEGY'],
    difficulty: 'EXPERT',
    players: '2–10 FRANCHISES',
    status: 'LIVE',
    accent: 'gold',
    description:
      'Live virtual bidding simulator with ₹130 Cr purses, dynamic increments, purse protection reserves, accelerated unsold rounds, Playing XI selection & 100-pt squad scoring.',
    href: '/rooms/create?game=auction',
    glyph: '₹130CR',
    icon: Gavel,
    tags: ['REAL-TIME BIDS', '10 FRANCHISES', 'PLAYING XI'],
  },
  {
    id: 'quiz',
    title: 'CRICKET QUIZ BATTLE',
    category: ['TRIVIA'],
    difficulty: 'CASUAL',
    players: '2–10 PLAYERS',
    status: 'COMING_SOON',
    accent: 'blue',
    description:
      'Rapid-fire multiple-choice and true/false trivia rounds with speed bonuses, category packs, and streak multipliers.',
    glyph: '???',
    icon: HelpCircle,
    tags: ['TIMED MCQ', 'STREAKS', 'ROADMAP'],
  },
  {
    id: 'guess',
    title: 'GUESS THE CRICKETER',
    category: ['TRIVIA', 'WORD'],
    difficulty: 'COMPETITIVE',
    players: '2–8 PLAYERS',
    status: 'COMING_SOON',
    accent: 'lime',
    description:
      'Decode silhouettes and progressive career clues. Points drop with every hint unlocked — buzz first to claim the round.',
    glyph: 'SILHOUETTE',
    icon: UserCheck,
    tags: ['CLUE REVEAL', 'FIRST BUZZ', 'ROADMAP'],
  },
  {
    id: 'wordle',
    title: 'CRICKET WORDLE',
    category: ['WORD'],
    difficulty: 'CASUAL',
    players: 'SOLO / DAILY',
    status: 'COMING_SOON',
    accent: 'lime',
    description:
      'Daily cricket player-name and terminology puzzle with exact-match and misplaced-letter feedback tiles.',
    glyph: 'SIXER',
    icon: Grid,
    tags: ['DAILY PUZZLE', '6 TRIES', 'ROADMAP'],
  },
  {
    id: 'playing-xi',
    title: 'BUILD YOUR PLAYING XI',
    category: ['STRATEGY'],
    difficulty: 'EXPERT',
    players: 'MULTIPLAYER DRAFT',
    status: 'COMING_SOON',
    accent: 'gold',
    description:
      'Pure squad-construction showdown under strict salary cap, role balance, and overseas player constraints.',
    glyph: 'XI',
    icon: Users,
    tags: ['SALARY CAP', 'AUTO-SCORE', 'ROADMAP'],
  },
];

export default function GamesPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('ALL');

  const filtered = useMemo(() => {
    return GAME_CATALOG.filter((g) => {
      if (category !== 'ALL' && !g.category.includes(category)) return false;
      if (difficulty !== 'ALL' && g.difficulty !== difficulty) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [search, category, difficulty]);

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 border-b border-cv-border pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="cv-label text-cv-lime">[ EXPLORE // GAME UNIVERSE ]</p>
            <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
              ALL ARENA <span className="text-cv-lime">GAMES.</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-cv-dim">
              Two server-authoritative multiplayer games are live today. Four more formats are in
              development on the shared CricVerse engine.
            </p>
          </div>
          <Link href="/rooms/join" className="cv-btn-secondary">
            JOIN WITH CODE
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 border border-cv-border bg-cv-surface p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cv-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search formats..."
              className="cv-input pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'LIVE', 'WORD', 'STRATEGY', 'TRIVIA'] as CategoryFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition',
                  category === cat
                    ? 'border-cv-lime bg-cv-lime text-[#080A08]'
                    : 'border-cv-border bg-cv-card text-cv-dim hover:border-cv-ink/40 hover:text-cv-ink',
                )}
              >
                {cat}
              </button>
            ))}

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyFilter)}
              aria-label="Filter by difficulty"
              className="border border-cv-border bg-cv-card px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-cv-ink focus:border-cv-lime focus:outline-none"
            >
              <option value="ALL">DIFFICULTY: ALL</option>
              <option value="CASUAL">CASUAL</option>
              <option value="COMPETITIVE">COMPETITIVE</option>
              <option value="EXPERT">EXPERT</option>
            </select>
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="border border-cv-border bg-cv-card p-14 text-center">
            <p className="font-heading text-lg uppercase text-cv-ink">No matching formats</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('ALL');
                setDifficulty('ALL');
              }}
              className="cv-btn-secondary mt-4"
            >
              RESET FILTERS
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filtered.map((game) => {
              const Icon = game.icon;
              const isLive = game.status === 'LIVE';
              const accentText =
                game.accent === 'gold'
                  ? 'text-cv-gold'
                  : game.accent === 'blue'
                    ? 'text-cv-blue'
                    : 'text-cv-lime';
              const accentBorder =
                game.accent === 'gold'
                  ? 'hover:border-cv-gold'
                  : game.accent === 'blue'
                    ? 'hover:border-cv-blue'
                    : 'hover:border-cv-lime';

              return (
                <TiltCard
                  key={game.id}
                  accent={game.accent}
                  className={cn(
                    'flex h-full flex-col border border-cv-border bg-cv-card p-7 transition-colors',
                    accentBorder,
                  )}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em]',
                            isLive
                              ? game.accent === 'gold'
                                ? 'border-cv-gold bg-cv-gold/10 text-cv-gold'
                                : 'border-cv-lime bg-cv-lime/10 text-cv-lime'
                              : 'border-cv-border bg-cv-surface text-cv-muted',
                          )}
                        >
                          {isLive && (
                            <span
                              className={cn(
                                'h-1.5 w-1.5 rounded-full',
                                game.accent === 'gold' ? 'bg-cv-gold' : 'bg-cv-lime',
                              )}
                            />
                          )}
                          {isLive ? 'LIVE NOW' : 'COMING SOON'}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-cv-muted">
                          {game.difficulty} · {game.players}
                        </span>
                      </div>

                      <div className="mt-6 flex items-center justify-between border border-cv-border/70 bg-cv-bg px-4 py-4">
                        <span className={cn('font-display text-2xl sm:text-3xl', accentText)}>
                          {game.glyph}
                        </span>
                        <Icon className={cn('h-7 w-7 opacity-80', accentText)} />
                      </div>

                      <h2 className="mt-5 font-display text-2xl uppercase text-cv-ink">
                        {game.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-cv-dim">
                        {game.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {game.tags.map((tag) => (
                          <span
                            key={tag}
                            className="border border-cv-border bg-cv-surface px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cv-dim"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-7 border-t border-cv-border pt-4">
                      {isLive && game.href ? (
                        <Link
                          href={game.href}
                          className={
                            game.accent === 'gold' ? 'cv-btn-gold w-full' : 'cv-btn-primary w-full'
                          }
                        >
                          HOST PRIVATE ROOM <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <button type="button" disabled className="cv-btn-secondary w-full">
                          IN ROADMAP — NOT YET PLAYABLE
                        </button>
                      )}
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
