'use client';

import { useEffect, useState } from 'react';
import type { LeaderboardEntry } from '@cricverse/shared-types';
import { Crown, Trophy } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AvatarBadge } from '@/components/AvatarBadge';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/cn';

const FORMAT_TABS = [
  { key: 'all', label: 'GLOBAL ALL' },
  { key: 'name-chain', label: 'NAME CHAIN' },
  { key: 'auction', label: 'AUCTION ARENA' },
] as const;

export default function LeaderboardPage() {
  const [game, setGame] = useState<'all' | 'name-chain' | 'auction'>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<LeaderboardEntry[]>(`/leaderboard?game=${game}`)
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [game]);

  const top3 = entries.slice(0, 3);

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 border-b border-cv-border pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="cv-label text-cv-gold">[ RANKINGS // COMPETITIVE ]</p>
            <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
              LEADER<span className="text-cv-gold">BOARD.</span>
            </h1>
            <p className="mt-2 text-xs text-cv-dim">
              Official standings computed from completed server-authoritative matches. Weekly,
              friends, and tournament ladders launch with Season 01.
            </p>
          </div>

          <div className="inline-flex flex-wrap border border-cv-border bg-cv-surface p-1">
            {FORMAT_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setGame(tab.key)}
                className={cn(
                  'px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition',
                  game === tab.key
                    ? 'bg-cv-lime text-[#080A08]'
                    : 'text-cv-dim hover:text-cv-ink',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Special Top 3 Podium (Gold / Silver / Bronze) */}
        {!loading && top3.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {top3.map((p) => {
              const style =
                p.rank === 1
                  ? { border: 'border-cv-gold', tag: 'bg-cv-gold text-[#080A08]', text: 'text-cv-gold', label: 'CHAMPION // #1' }
                  : p.rank === 2
                    ? { border: 'border-[#D2D4CC]', tag: 'bg-[#D2D4CC] text-[#080A08]', text: 'text-[#D2D4CC]', label: 'RUNNER-UP // #2' }
                    : { border: 'border-[#CD7F32]', tag: 'bg-[#CD7F32] text-[#080A08]', text: 'text-[#CD7F32]', label: 'THIRD // #3' };

              return (
                <div key={p.userId} className={cn('border bg-cv-card p-6', style.border)}>
                  <div className="flex items-center justify-between">
                    <span className={cn('px-2 py-0.5 font-mono text-[10px] font-bold uppercase', style.tag)}>
                      {style.label}
                    </span>
                    {p.rank === 1 && <Crown className="h-5 w-5 text-cv-gold" />}
                  </div>
                  <div className="mt-5 flex items-center gap-3.5">
                    <AvatarBadge avatar={p.avatar} name={p.displayName} size="lg" />
                    <div>
                      <p className="font-display text-xl uppercase text-cv-ink">{p.displayName}</p>
                      <p className="font-mono text-[10px] uppercase text-cv-dim">
                        {p.wins}W / {p.matchesPlayed}M ({p.winRate}%)
                      </p>
                    </div>
                  </div>
                  <p className={cn('mt-5 font-display text-4xl', style.text)}>
                    {p.totalPoints} <span className="font-mono text-xs text-cv-muted">PTS</span>
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Full Editorial Table */}
        <div className="border border-cv-border bg-cv-card">
          {loading ? (
            <div className="py-16 text-center font-mono text-xs uppercase text-cv-dim">
              LOADING STANDINGS...
            </div>
          ) : entries.length === 0 ? (
            <div className="py-16 text-center">
              <Trophy className="mx-auto h-10 w-10 text-cv-gold/50" />
              <p className="mt-3 font-heading text-base font-bold uppercase text-cv-ink">
                NO COMPLETED MATCHES YET
              </p>
              <p className="mt-1 text-xs text-cv-dim">
                Finish a game to record the first ranked entry on CricVerse.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cv-border bg-cv-surface font-mono text-[10px] uppercase tracking-[0.16em] text-cv-dim">
                  <tr>
                    <th className="px-5 py-3.5">Rank</th>
                    <th className="px-5 py-3.5">Player</th>
                    <th className="px-5 py-3.5 text-right">Wins</th>
                    <th className="px-5 py-3.5 text-right">Matches</th>
                    <th className="px-5 py-3.5 text-right">Win %</th>
                    <th className="px-5 py-3.5 text-right">Best</th>
                    <th className="px-5 py-3.5 text-right">Total Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cv-border">
                  {entries.map((entry) => (
                    <tr key={entry.userId} className="transition hover:bg-cv-elevated">
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            'inline-flex h-7 w-7 items-center justify-center font-mono text-xs font-bold',
                            entry.rank === 1
                              ? 'bg-cv-gold text-[#080A08]'
                              : entry.rank === 2
                                ? 'bg-[#D2D4CC] text-[#080A08]'
                                : entry.rank === 3
                                  ? 'bg-[#CD7F32] text-[#080A08]'
                                  : 'bg-cv-bg text-cv-dim',
                          )}
                        >
                          {entry.rank}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge avatar={entry.avatar} name={entry.displayName} size="sm" />
                          <span className="font-heading font-bold uppercase text-cv-ink">
                            {entry.displayName}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-cv-gold">
                        {entry.wins}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-cv-dim">
                        {entry.matchesPlayed}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-cv-dim">
                        {entry.winRate}%
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-cv-dim">
                        {entry.bestScore}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-cv-lime">
                        {entry.totalPoints}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
