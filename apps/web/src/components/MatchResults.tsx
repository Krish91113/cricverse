'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type {
  MatchResultSummary,
  NameChainHistoryEntry,
  PlayingXIScoreBreakdown,
  RoomView,
} from '@cricverse/shared-types';
import { ArrowLeft, CheckCircle2, Crown, RotateCcw } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatINR } from '@/lib/format';
import { AvatarBadge } from './AvatarBadge';
import { useToast } from './ToastProvider';

const Trophy3D = dynamic(() => import('./three/Trophy3D').then((m) => m.Trophy3D), {
  ssr: false,
  loading: () => <div className="h-36 w-36 border border-cv-gold/40 bg-cv-surface" />,
});

export function MatchResults({
  result,
  currentUserId,
}: {
  result: MatchResultSummary;
  currentUserId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [rematching, setRematching] = useState(false);

  const handleRematch = async () => {
    setRematching(true);
    try {
      const nextRoom = await apiFetch<RoomView>(`/rooms/${result.roomId}/rematch`, {
        method: 'POST',
      });
      toast(`Rematch room ${nextRoom.code} created.`, 'success');
      router.push(`/rooms/${nextRoom.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to start rematch.', 'error');
    } finally {
      setRematching(false);
    }
  };

  const winner = result.rankings[0];
  const isNameChain = result.gameKey === 'name-chain';
  const acceptedSequence = isNameChain
    ? ((result.details.acceptedSequence as NameChainHistoryEntry[] | undefined) ?? [])
    : [];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden border-2 border-cv-gold bg-cv-card p-8 sm:p-10">
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="flex justify-center md:col-span-4">
            <Trophy3D className="h-44 w-44" />
          </div>
          <div className="space-y-4 text-center md:col-span-8 md:text-left">
            <p className="cv-label text-cv-gold">
              [ MATCH COMPLETED // {isNameChain ? 'CRICKET NAME CHAIN' : 'IPL AUCTION ARENA'} ]
            </p>
            <h1 className="font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
              {winner?.outcome === 'WINNER' ? `${winner.displayName} WINS.` : 'MATCH FINISHED.'}
            </h1>
            {winner && (
              <p className="font-mono text-sm uppercase text-cv-gold">
                FINAL SCORE: {winner.finalScore}
                {!isNameChain ? ' / 100' : ' PTS'}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-3 pt-2 md:justify-start">
              <button type="button" onClick={handleRematch} disabled={rematching} className="cv-btn-primary px-7">
                <RotateCcw className="h-4 w-4" />
                {rematching ? 'CREATING...' : 'REMATCH'}
              </button>
              <button type="button" onClick={() => router.push('/lobby')} className="cv-btn-secondary px-7">
                <ArrowLeft className="h-4 w-4" /> LOBBY
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Standings */}
      <div className="border border-cv-border bg-cv-card">
        <div className="border-b border-cv-border px-5 py-3.5">
          <span className="cv-label text-cv-ink">FINAL STANDINGS</span>
        </div>
        <div className="divide-y divide-cv-border">
          {result.rankings.map((entry) => {
            const isMe = entry.userId === currentUserId;
            const breakdown = !isNameChain
              ? (entry.stats.breakdown as PlayingXIScoreBreakdown | null)
              : null;
            return (
              <div
                key={entry.userId}
                className={cn(
                  'flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between',
                  isMe && 'bg-cv-lime/5',
                )}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={cn(
                      'inline-flex h-9 w-9 shrink-0 items-center justify-center font-mono text-sm font-bold',
                      entry.rank === 1
                        ? 'bg-cv-gold text-[#080A08]'
                        : entry.rank === 2
                          ? 'bg-[#D2D4CC] text-[#080A08]'
                          : entry.rank === 3
                            ? 'bg-[#CD7F32] text-[#080A08]'
                            : 'bg-cv-elevated text-cv-dim',
                    )}
                  >
                    #{entry.rank}
                  </span>
                  <AvatarBadge avatar={entry.avatar} name={entry.displayName} />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-heading text-sm font-bold uppercase text-cv-ink">
                        {entry.displayName}
                      </span>
                      {entry.rank === 1 && entry.outcome === 'WINNER' && (
                        <Crown className="h-4 w-4 text-cv-gold" />
                      )}
                    </div>
                    {isNameChain ? (
                      <p className="font-mono text-[10px] uppercase text-cv-dim">
                        {String(entry.stats.validAnswers ?? 0)} OK ·{' '}
                        {String(entry.stats.invalidAnswers ?? 0)} ERR ·{' '}
                        {String(entry.stats.timeouts ?? 0)} TO
                      </p>
                    ) : (
                      <p className="font-mono text-[10px] uppercase text-cv-dim">
                        {String(entry.stats.franchiseName || '')} · PURSE{' '}
                        {formatINR(Number(entry.stats.purseRemainingLakhs ?? 0))}
                      </p>
                    )}
                    {breakdown && !breakdown.qualified && (
                      <p className="font-mono text-[10px] text-[#FF5A5F]">
                        DQ: {breakdown.disqualificationReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-display text-2xl text-cv-lime">
                    {entry.finalScore}
                    {!isNameChain && <span className="font-mono text-xs text-cv-muted"> /100</span>}
                  </p>
                  {breakdown && breakdown.qualified && (
                    <p className="font-mono text-[10px] text-cv-dim">
                      XI {breakdown.playerRatingsScore} · ROLE {breakdown.roleBalanceScore} · BENCH{' '}
                      {breakdown.benchDepthScore} · C {breakdown.captainLeadershipScore} · VAL{' '}
                      {breakdown.valueForMoneyScore}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isNameChain && acceptedSequence.length > 0 && (
        <div className="border border-cv-border bg-cv-card p-5">
          <p className="mb-3 flex items-center gap-2 cv-label text-cv-lime">
            <CheckCircle2 className="h-3.5 w-3.5" /> ACCEPTED PLAYER CHAIN ({acceptedSequence.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {acceptedSequence.map((item) => (
              <div
                key={`${item.turnNumber}-${item.cricketPlayerId}`}
                className="border border-cv-border bg-cv-surface px-3 py-1.5 font-mono text-[11px]"
              >
                <span className="text-cv-muted">#{item.turnNumber}</span>{' '}
                <span className="text-cv-ink">{item.canonicalName}</span>{' '}
                <span className="text-cv-lime">→ {item.endingLetter}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
