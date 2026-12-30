'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { PublicUser, UserMatchHistoryItem } from '@cricverse/shared-types';
import { Award, History, Lock, Save, Trophy } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AvatarBadge } from '@/components/AvatarBadge';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';
import { AVATAR_OPTIONS, formatRelativeTime } from '@/lib/format';
import { computeProgression } from '@/lib/progression';

const Trophy3D = dynamic(() => import('@/components/three/Trophy3D').then((m) => m.Trophy3D), {
  ssr: false,
  loading: () => <div className="h-36 w-36 border border-cv-gold/40 bg-cv-surface" />,
});

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('cricket-ball');
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<UserMatchHistoryItem[]>([]);

  useEffect(() => {
    if (!loading && !user) router.replace('/auth?next=/profile');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setAvatar(user.avatar);
    apiFetch<UserMatchHistoryItem[]>('/users/me/matches')
      .then(setHistory)
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <AppShell>
        <div className="py-24 text-center font-mono text-xs uppercase text-cv-dim">
          LOADING PROFILE...
        </div>
      </AppShell>
    );
  }

  const prog = computeProgression(history);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch<PublicUser>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName, avatar }),
      });
      await refreshUser();
      toast('Profile saved.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Hero Profile Strip */}
        <div className="grid gap-6 border border-cv-border bg-cv-card p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-wrap items-center gap-5 lg:col-span-8">
            <AvatarBadge avatar={avatar} name={displayName || user.displayName} size="xl" />
            <div className="flex-1 min-w-[200px]">
              <p className="cv-label text-cv-lime">[ PLAYER PROFILE // LVL {prog.level} ]</p>
              <h1 className="mt-1 font-display text-3xl uppercase text-cv-ink sm:text-4xl">
                {user.displayName}
              </h1>
              <p className="font-mono text-xs text-cv-dim">
                {user.email}
                {prog.favoriteGame ? ` · FAV: ${prog.favoriteGame.toUpperCase()}` : ''}
              </p>

              <div className="mt-4 max-w-md space-y-1.5">
                <div className="flex justify-between font-mono text-[10px] uppercase">
                  <span className="text-cv-dim">LEVEL {prog.level} XP</span>
                  <span className="text-cv-lime">
                    {prog.xpInLevel}/{prog.xpForNextLevel}
                  </span>
                </div>
                <div className="h-2.5 w-full border border-cv-border bg-cv-bg">
                  <div className="h-full bg-cv-lime" style={{ width: `${prog.xpPercent}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center lg:col-span-4 lg:justify-end">
            <div className="flex items-center gap-4 border border-cv-gold/40 bg-cv-surface px-4 py-2">
              <Trophy3D className="h-28 w-28" />
              <div>
                <p className="cv-label text-cv-gold">WINS</p>
                <p className="font-display text-4xl text-cv-gold">{prog.wins}</p>
                <p className="font-mono text-[10px] text-cv-dim">{prog.winRate}% RATE</p>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements Shelf */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="inline-flex items-center gap-2 cv-label text-cv-gold">
              <Award className="h-4 w-4" /> ACHIEVEMENTS ({prog.achievements.filter((a) => a.unlocked).length}/{prog.achievements.length})
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {prog.achievements.map((badge) => (
              <div
                key={badge.id}
                className={cn(
                  'border p-4 transition',
                  badge.unlocked
                    ? badge.tier === 'gold'
                      ? 'border-cv-gold bg-cv-gold/10'
                      : badge.tier === 'blue'
                        ? 'border-cv-blue bg-cv-blue/10'
                        : 'border-cv-lime bg-cv-lime/10'
                    : 'border-cv-border bg-cv-surface opacity-60',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading text-sm font-bold uppercase text-cv-ink">
                    {badge.title}
                  </span>
                  {badge.unlocked ? (
                    <Trophy
                      className={cn(
                        'h-4 w-4',
                        badge.tier === 'gold'
                          ? 'text-cv-gold'
                          : badge.tier === 'blue'
                            ? 'text-cv-blue'
                            : 'text-cv-lime',
                      )}
                    />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-cv-muted" />
                  )}
                </div>
                <p className="mt-1 text-xs text-cv-dim">{badge.description}</p>
                <p className="mt-3 font-mono text-[10px] uppercase text-cv-ink">
                  {badge.unlocked ? 'UNLOCKED' : badge.progressLabel}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Edit Profile */}
          <form onSubmit={handleSave} className="space-y-4 border border-cv-border bg-cv-card p-6 lg:col-span-4">
            <p className="cv-label text-cv-ink">EDIT IDENTITY</p>
            <div>
              <label htmlFor="profName" className="cv-label mb-1.5 block">Display Name</label>
              <input
                id="profName"
                type="text"
                minLength={2}
                maxLength={28}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="cv-input"
              />
            </div>

            <div>
              <span className="cv-label mb-1.5 block">Avatar Monogram</span>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvatar(opt.id)}
                    className={cn(
                      'border py-2 font-mono text-[10px] font-bold uppercase transition',
                      avatar === opt.id
                        ? 'border-cv-lime bg-cv-lime text-[#080A08]'
                        : 'border-cv-border bg-cv-bg text-cv-dim hover:text-cv-ink',
                    )}
                  >
                    {opt.glyph}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" disabled={saving} className="cv-btn-primary w-full">
              <Save className="h-4 w-4" />
              {saving ? 'SAVING...' : 'SAVE CHANGES'}
            </button>
          </form>

          {/* Match History */}
          <div className="border border-cv-border bg-cv-card lg:col-span-8">
            <div className="flex items-center justify-between border-b border-cv-border px-5 py-3.5">
              <span className="inline-flex items-center gap-2 cv-label text-cv-ink">
                <History className="h-4 w-4 text-cv-lime" /> MATCH HISTORY ({history.length})
              </span>
              <Link href="/lobby" className="font-mono text-[10px] text-cv-lime hover:underline">
                NEW MATCH →
              </Link>
            </div>
            {history.length === 0 ? (
              <div className="p-12 text-center text-xs text-cv-dim">
                No matches played yet.
              </div>
            ) : (
              <div className="divide-y divide-cv-border">
                {history.map((item) => (
                  <Link
                    key={item.matchId}
                    href={`/matches/${item.matchId}`}
                    className="flex flex-col gap-2 px-5 py-4 transition hover:bg-cv-elevated sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-sm font-bold uppercase text-cv-ink">
                          {item.gameName}
                        </span>
                        <span className="font-mono text-xs text-cv-muted">#{item.roomCode}</span>
                        {item.outcome === 'WINNER' && (
                          <span className="bg-cv-gold px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#080A08]">
                            WIN
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-cv-dim">
                        {formatRelativeTime(item.startedAt)} · {item.playerCount}P · {item.status}
                      </p>
                    </div>
                    <p className="font-mono text-lg font-bold text-cv-lime">
                      {item.finalScore}
                      <span className="text-[10px] text-cv-muted">
                        {item.gameKey === 'auction' ? ' /100' : ' PTS'}
                      </span>
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
