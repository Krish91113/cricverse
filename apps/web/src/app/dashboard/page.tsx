'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { UserMatchHistoryItem } from '@cricverse/shared-types';
import {
  ArrowRight,
  Flame,
  Gavel,
  Link2,
  LogIn,
  Plus,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AvatarBadge } from '@/components/AvatarBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatRelativeTime } from '@/lib/format';
import { computeProgression } from '@/lib/progression';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [history, setHistory] = useState<UserMatchHistoryItem[]>([]);
  const [openRoomsCount, setOpenRoomsCount] = useState<number>(0);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth?next=/dashboard');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<UserMatchHistoryItem[]>('/users/me/matches')
      .then(setHistory)
      .catch(() => {});
    apiFetch<{ openRooms: number }>('/leaderboard/stats')
      .then((s) => setOpenRoomsCount(s.openRooms))
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <AppShell>
        <div className="py-24 text-center font-mono text-xs uppercase tracking-widest text-cv-dim">
          LOADING HQ...
        </div>
      </AppShell>
    );
  }

  const prog = computeProgression(history);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="flex flex-col justify-between border border-cv-border bg-cv-card p-6 sm:p-8 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-4">
              <AvatarBadge avatar={user.avatar} name={user.displayName} size="lg" />
              <div>
                <p className="cv-label text-cv-lime">[ PLAYER HQ // LVL {prog.level} ]</p>
                <h1 className="mt-1 font-display text-3xl uppercase text-cv-ink sm:text-4xl">
                  WELCOME, {user.displayName}.
                </h1>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
                <span className="text-cv-dim">XP PROGRESS</span>
                <span className="text-cv-lime">
                  {prog.xpInLevel} / {prog.xpForNextLevel} XP ({prog.totalXP} TOTAL)
                </span>
              </div>
              <div className="h-3 w-full border border-cv-border bg-cv-bg">
                <div
                  className="h-full bg-cv-lime transition-all duration-500"
                  style={{ width: `${prog.xpPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Primary Quick Actions */}
          <div className="flex flex-col justify-between border border-cv-lime/60 bg-cv-surface p-6 lg:col-span-4">
            <p className="cv-label text-cv-lime">[ QUICK DEPLOY ]</p>
            <div className="mt-4 grid gap-2.5">
              <Link href="/rooms/create" className="cv-btn-primary w-full justify-between py-3">
                <span className="inline-flex items-center gap-2">
                  <Plus className="h-4 w-4" /> CREATE ROOM
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/rooms/join" className="cv-btn-secondary w-full justify-between py-3">
                <span className="inline-flex items-center gap-2">
                  <LogIn className="h-4 w-4" /> JOIN WITH CODE
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/games" className="cv-btn-secondary py-2.5 text-[10px]">
                  PLAY NOW
                </Link>
                <Link href="/leaderboard" className="cv-btn-secondary py-2.5 text-[10px]">
                  <Trophy className="h-3.5 w-3.5 text-cv-gold" /> RANKS
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Editorial Metrics Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'TOTAL WINS', value: prog.wins, color: 'text-cv-gold' },
            { label: 'MATCHES PLAYED', value: prog.completedMatches, color: 'text-cv-ink' },
            { label: 'WIN RATE', value: `${prog.winRate}%`, color: 'text-cv-lime' },
            {
              label: 'WIN STREAK',
              value: prog.currentWinStreak,
              color: 'text-cv-blue',
              icon: Flame,
            },
          ].map((stat) => (
            <div key={stat.label} className="border border-cv-border bg-cv-card p-5">
              <p className="cv-label">{stat.label}</p>
              <p className={`mt-2 font-display text-4xl ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Activity + Fast Launch */}
          <div className="space-y-6 lg:col-span-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <Link
                href="/rooms/create?game=name-chain"
                className="group border border-cv-border bg-cv-card p-5 transition hover:border-cv-lime"
              >
                <div className="flex items-center justify-between">
                  <Link2 className="h-5 w-5 text-cv-lime" />
                  <span className="font-mono text-[10px] text-cv-lime">LIVE →</span>
                </div>
                <p className="mt-4 font-display text-xl uppercase text-cv-ink">
                  CRICKET NAME CHAIN
                </p>
                <p className="mt-1 text-xs text-cv-dim">Launch a turn-based chain room.</p>
              </Link>
              <Link
                href="/rooms/create?game=auction"
                className="group border border-cv-border bg-cv-card p-5 transition hover:border-cv-gold"
              >
                <div className="flex items-center justify-between">
                  <Gavel className="h-5 w-5 text-cv-gold" />
                  <span className="font-mono text-[10px] text-cv-gold">LIVE →</span>
                </div>
                <p className="mt-4 font-display text-xl uppercase text-cv-ink">
                  IPL AUCTION ARENA
                </p>
                <p className="mt-1 text-xs text-cv-dim">Host a ₹130 Cr franchise auction.</p>
              </Link>
            </div>

            <div className="border border-cv-border bg-cv-card">
              <div className="flex items-center justify-between border-b border-cv-border px-5 py-3.5">
                <span className="cv-label text-cv-ink">RECENT ACTIVITY</span>
                <Link href="/profile" className="font-mono text-[10px] text-cv-lime hover:underline">
                  ALL MATCHES →
                </Link>
              </div>
              {history.length === 0 ? (
                <div className="p-8 text-center text-xs text-cv-dim">
                  No matches yet. Create a room or join with a code to start earning XP!
                </div>
              ) : (
                <div className="divide-y divide-cv-border">
                  {history.slice(0, 6).map((item) => (
                    <Link
                      key={item.matchId}
                      href={`/matches/${item.matchId}`}
                      className="flex items-center justify-between px-5 py-3.5 transition hover:bg-cv-elevated"
                    >
                      <div>
                        <p className="font-heading text-sm font-bold uppercase text-cv-ink">
                          {item.gameName}{' '}
                          <span className="font-mono text-xs text-cv-muted">#{item.roomCode}</span>
                        </p>
                        <p className="font-mono text-[10px] text-cv-dim">
                          {formatRelativeTime(item.startedAt)} · {item.status}
                        </p>
                      </div>
                      <div className="text-right font-mono text-xs">
                        <span
                          className={
                            item.outcome === 'WINNER'
                              ? 'font-bold text-cv-gold'
                              : 'text-cv-lime'
                          }
                        >
                          {item.outcome === 'WINNER' ? 'WIN · ' : ''}
                          {item.finalScore}
                          {item.gameKey === 'auction' ? '/100' : ' PTS'}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Tournaments + Friends Status */}
          <div className="space-y-4 lg:col-span-4">
            <div className="border border-cv-gold/40 bg-cv-card p-5">
              <p className="cv-label text-cv-gold">[ UPCOMING ]</p>
              <h2 className="mt-2 font-heading text-lg font-bold uppercase text-cv-ink">
                SEASON 01 TOURNAMENTS
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-cv-dim">
                Bracket tournaments and weekly ladders are scheduled for an upcoming release.
              </p>
              <Link href="/tournaments" className="cv-btn-secondary mt-4 w-full">
                VIEW ROADMAP
              </Link>
            </div>

            <div className="border border-cv-border bg-cv-surface p-5">
              <div className="flex items-center gap-2 cv-label text-cv-ink">
                <Users className="h-3.5 w-3.5 text-cv-blue" />
                <span>FRIENDS &amp; LOBBY</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-cv-dim">
                {openRoomsCount} open waiting room(s) right now. Friends system arrives in a future
                update — share invite codes directly for instant play.
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-cv-border pt-3 font-mono text-[10px] text-cv-lime">
                <Zap className="h-3.5 w-3.5" />
                <span>ACHIEVEMENTS: {prog.achievements.filter((a) => a.unlocked).length}/6 UNLOCKED</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
