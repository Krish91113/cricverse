'use client';

import { useMemo, useState } from 'react';
import { isBowlingOption, suggestBestPlayingXI, validatePlayingXI } from '@cricverse/game-rules';
import type { AuctionSnapshot } from '@cricverse/shared-types';
import {
  CheckCircle2,
  FastForward,
  Gavel,
  Pause,
  Play,
  ShieldAlert,
  Sparkles,
  Star,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatINR, makeIdempotencyKey } from '@/lib/format';
import { getSocket } from '@/lib/socket';
import { ConnectionBadge } from './ConnectionBadge';
import { CountdownTimer } from './CountdownTimer';
import { FranchiseLogo } from './FranchiseLogo';
import { useToast } from './ToastProvider';

interface AuctionBoardProps {
  snapshot: AuctionSnapshot;
  currentUserId: string;
  connected: boolean;
}

const ROLE_TAG: Record<string, string> = {
  BATTER: 'border-cv-blue/60 bg-cv-blue/10 text-cv-blue',
  BOWLER: 'border-cv-lime/60 bg-cv-lime/10 text-cv-lime',
  ALL_ROUNDER: 'border-cv-gold/60 bg-cv-gold/10 text-cv-gold',
  WICKETKEEPER: 'border-cv-ink/40 bg-cv-elevated text-cv-ink',
};

export function AuctionBoard({ snapshot, currentUserId, connected }: AuctionBoardProps) {
  const { toast } = useToast();
  const [bidding, setBidding] = useState(false);

  const [selectedXI, setSelectedXI] = useState<string[]>([]);
  const [captainId, setCaptainId] = useState<string>('');
  const [impactId, setImpactId] = useState<string>('');
  const [submittingXI, setSubmittingXI] = useState(false);

  const myTeam = snapshot.teams.find((t) => t.userId === currentUserId);
  const isHost = snapshot.hostUserId === currentUserId;
  const isHighestBidder = snapshot.currentBidderUserId === currentUserId;
  const currentLot = snapshot.currentLot;

  const canBidReason = useMemo(() => {
    if (!currentLot || snapshot.phase !== 'BIDDING' || snapshot.status !== 'IN_PROGRESS') {
      return 'BIDDING CLOSED';
    }
    if (!myTeam) return 'SPECTATING';
    if (isHighestBidder) return 'YOU HOLD HIGHEST BID';
    if (myTeam.squadCount >= snapshot.settings.maxSquadSize) return 'SQUAD FULL';
    if (currentLot.isOverseas && myTeam.overseasCount >= snapshot.settings.maxOverseas) {
      return 'OVERSEAS CAP REACHED';
    }
    if (snapshot.nextMinimumBidLakhs > myTeam.maxBidAllowedLakhs) {
      return `PURSE PROTECTION (MAX ${formatINR(myTeam.maxBidAllowedLakhs)})`;
    }
    return null;
  }, [currentLot, snapshot, myTeam, isHighestBidder]);

  const placeBid = (amountLakhs: number) => {
    if (!currentLot || bidding || canBidReason) return;
    const socket = getSocket();
    if (!socket) return;
    setBidding(true);
    socket.emit(
      'auction:place-bid',
      {
        matchId: snapshot.matchId,
        lotId: currentLot.lotId,
        amountLakhs,
        idempotencyKey: makeIdempotencyKey('bid'),
      },
      (res) => {
        setBidding(false);
        if (!res.ok) toast(res.error?.message || 'Bid rejected.', 'error');
      },
    );
  };

  const handleHostAction = (action: 'skip' | 'pause' | 'resume' | 'finish') => {
    const socket = getSocket();
    if (!socket) return;
    if (action === 'skip' && currentLot) {
      socket.emit('auction:skip-lot', { matchId: snapshot.matchId, lotId: currentLot.lotId });
    } else if (action === 'pause') {
      socket.emit('match:pause', { matchId: snapshot.matchId, paused: true });
    } else if (action === 'resume') {
      socket.emit('match:pause', { matchId: snapshot.matchId, paused: false });
    } else if (action === 'finish') {
      socket.emit('auction:finish-bidding', { matchId: snapshot.matchId });
    }
  };

  // ==================== PLAYING XI PHASE ====================
  if (snapshot.phase === 'PLAYING_XI') {
    const squad = myTeam?.squad ?? [];
    const validation = validatePlayingXI(squad, selectedXI, captainId, impactId || null);

    const toggleInXI = (playerId: string) => {
      if (myTeam?.playingXISubmitted) return;
      setSelectedXI((prev) => {
        if (prev.includes(playerId)) {
          if (captainId === playerId) setCaptainId('');
          return prev.filter((id) => id !== playerId);
        }
        if (prev.length >= 11) {
          toast('11 players already selected.', 'info');
          return prev;
        }
        if (impactId === playerId) setImpactId('');
        return [...prev, playerId];
      });
    };

    const handleAutoPick = () => {
      const suggestion = suggestBestPlayingXI(squad);
      if (!suggestion) {
        toast('Could not build a valid XI from this squad.', 'error');
        return;
      }
      setSelectedXI(suggestion.playingXIIds);
      setCaptainId(suggestion.captainId);
      setImpactId(suggestion.impactPlayerId || '');
      toast('Suggested a balanced valid Playing XI.', 'success');
    };

    const handleSubmitXI = () => {
      const socket = getSocket();
      if (!socket) return;
      setSubmittingXI(true);
      socket.emit(
        'auction:submit-xi',
        {
          matchId: snapshot.matchId,
          playingXIIds: selectedXI,
          captainId,
          impactPlayerId: impactId || null,
        },
        (res) => {
          setSubmittingXI(false);
          if (!res.ok) toast(res.error?.message || 'Invalid Playing XI.', 'error');
          else toast('Playing XI locked!', 'success');
        },
      );
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border border-cv-gold bg-cv-card p-6">
          <div>
            <p className="cv-label text-cv-gold">[ PHASE 02 // PLAYING XI SELECTION ]</p>
            <h1 className="mt-1 font-display text-3xl uppercase text-cv-ink">
              LOCK YOUR <span className="text-cv-gold">XI &amp; CAPTAIN.</span>
            </h1>
            <p className="mt-1 font-mono text-[11px] uppercase text-cv-dim">
              11 PLAYERS · ≥1 WK · ≥5 BOWLERS · ≤4 OVERSEAS
            </p>
          </div>
          <CountdownTimer
            deadlineIso={snapshot.playingXIDeadlineAt}
            serverNowIso={snapshot.serverNow}
            totalSeconds={300}
            warningSeconds={30}
            compact
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {snapshot.teams.map((t) => (
            <span
              key={t.teamId}
              className={cn(
                'inline-flex items-center gap-1.5 border px-3 py-1 font-mono text-[10px] uppercase',
                t.playingXISubmitted
                  ? 'border-cv-lime bg-cv-lime/10 text-cv-lime'
                  : 'border-cv-border bg-cv-surface text-cv-dim',
              )}
            >
              {t.playingXISubmitted && <CheckCircle2 className="h-3 w-3" />}
              {t.shortCode}: {t.squadCount}
            </span>
          ))}
        </div>

        {squad.length < 11 ? (
          <div className="border border-cv-border bg-cv-card p-10 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-[#FF5A5F]" />
            <h2 className="mt-3 font-display text-xl uppercase text-cv-ink">
              UNDER MINIMUM XI ({squad.length}/11)
            </h2>
            <p className="mt-1 text-xs text-cv-dim">
              Waiting for other franchises to finish locking their Playing XI.
            </p>
          </div>
        ) : myTeam?.playingXISubmitted ? (
          <div className="border border-cv-lime bg-cv-card p-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-cv-lime" />
            <h2 className="mt-3 font-display text-2xl uppercase text-cv-ink">PLAYING XI LOCKED</h2>
            <p className="mt-1 text-xs text-cv-dim">Awaiting remaining franchises...</p>
          </div>
        ) : (
          <div className="space-y-5 border border-cv-border bg-cv-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 font-mono text-[10px] font-bold uppercase">
                <span className="border border-cv-border bg-cv-bg px-3 py-1 text-cv-ink">
                  XI: {selectedXI.length}/11
                </span>
                <span className={cn('border px-3 py-1', validation.wicketkeeperCount >= 1 ? 'border-cv-lime text-cv-lime' : 'border-[#FF5A5F] text-[#FF5A5F]')}>
                  WK: {validation.wicketkeeperCount}
                </span>
                <span className={cn('border px-3 py-1', validation.bowlingOptionCount >= 5 ? 'border-cv-lime text-cv-lime' : 'border-[#FF5A5F] text-[#FF5A5F]')}>
                  BOWL: {validation.bowlingOptionCount}/5+
                </span>
                <span className={cn('border px-3 py-1', validation.overseasCount <= 4 ? 'border-cv-lime text-cv-lime' : 'border-[#FF5A5F] text-[#FF5A5F]')}>
                  OS: {validation.overseasCount}/4
                </span>
              </div>
              <button type="button" onClick={handleAutoPick} className="cv-btn-secondary py-1.5 text-[10px]">
                <Sparkles className="h-3.5 w-3.5 text-cv-gold" /> AUTO-SUGGEST BEST XI
              </button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {squad.map((p) => {
                const inXI = selectedXI.includes(p.cricketPlayerId);
                const isCapt = captainId === p.cricketPlayerId;
                const isImp = impactId === p.cricketPlayerId;
                return (
                  <div
                    key={p.cricketPlayerId}
                    className={cn(
                      'border p-3 transition',
                      inXI
                        ? 'border-cv-lime bg-cv-lime/10'
                        : isImp
                          ? 'border-cv-blue bg-cv-blue/10'
                          : 'border-cv-border bg-cv-surface',
                    )}
                  >
                    <button type="button" onClick={() => toggleInXI(p.cricketPlayerId)} className="w-full text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-heading text-sm font-bold uppercase text-cv-ink">
                          {p.canonicalName}
                        </span>
                        <span className="font-mono text-xs font-bold text-cv-gold">{p.rating}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase">
                        <span className={cn('border px-1.5 py-0.5', ROLE_TAG[p.role])}>
                          {p.role.replace('_', ' ')}
                        </span>
                        {p.isOverseas && <span className="text-cv-blue">OS</span>}
                        {isBowlingOption(p) && <span className="text-cv-lime">BOWL</span>}
                        <span className="text-cv-muted">{formatINR(p.purchasePriceLakhs)}</span>
                      </div>
                    </button>
                    <div className="mt-2 flex gap-1.5">
                      {inXI && (
                        <button
                          type="button"
                          onClick={() => setCaptainId(p.cricketPlayerId)}
                          className={cn(
                            'inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[9px] font-bold uppercase',
                            isCapt
                              ? 'border-cv-gold bg-cv-gold text-[#080A08]'
                              : 'border-cv-border bg-cv-bg text-cv-dim hover:text-cv-ink',
                          )}
                        >
                          <Star className="h-3 w-3" /> {isCapt ? 'CAPTAIN' : 'SET C'}
                        </button>
                      )}
                      {!inXI && snapshot.settings.impactPlayerEnabled && (
                        <button
                          type="button"
                          onClick={() => setImpactId(isImp ? '' : p.cricketPlayerId)}
                          className={cn(
                            'border px-2 py-0.5 font-mono text-[9px] font-bold uppercase',
                            isImp
                              ? 'border-cv-blue bg-cv-blue text-[#080A08]'
                              : 'border-cv-border bg-cv-bg text-cv-dim hover:text-cv-ink',
                          )}
                        >
                          {isImp ? 'IMPACT' : 'SET IMPACT'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cv-border pt-4">
              <p className="font-mono text-[11px] uppercase text-[#FF5A5F]">
                {!validation.valid ? validation.reason : ''}
              </p>
              <button
                type="button"
                disabled={!validation.valid || submittingXI}
                onClick={handleSubmitXI}
                className="cv-btn-gold px-8 py-3"
              >
                {submittingXI ? 'SUBMITTING...' : 'SUBMIT PLAYING XI'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== LIVE AUCTION FLOOR ====================
  return (
    <div className="space-y-4">
      {/* Top Broadcast Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-cv-border bg-cv-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 border border-cv-gold bg-cv-gold/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cv-gold">
            <Gavel className="h-3 w-3" />
            AUCTION · {snapshot.settings.mode}
            {snapshot.isAcceleratedRound && ' · ACCEL'}
          </span>
          <span className="font-mono text-xs text-cv-dim">
            LOT <strong className="text-cv-ink">{Math.max(1, snapshot.currentLotIndex + 1)}</strong>/{snapshot.totalLots}
          </span>
          <span className="font-mono text-xs text-cv-dim">
            SOLD <strong className="text-cv-lime">{snapshot.soldCount}</strong> · UNSOLD{' '}
            <strong className="text-cv-ink">{snapshot.unsoldCount}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ConnectionBadge connected={connected} />
          {isHost && (
            <>
              <button
                type="button"
                onClick={() => handleHostAction(snapshot.status === 'PAUSED' ? 'resume' : 'pause')}
                className="cv-btn-secondary py-1.5 text-[10px]"
              >
                {snapshot.status === 'PAUSED' ? <><Play className="h-3 w-3" /> RESUME</> : <><Pause className="h-3 w-3" /> PAUSE</>}
              </button>
              <button
                type="button"
                onClick={() => handleHostAction('skip')}
                disabled={snapshot.phase !== 'BIDDING'}
                className="cv-btn-secondary py-1.5 text-[10px]"
              >
                <FastForward className="h-3 w-3" /> CLOSE LOT
              </button>
              <button
                type="button"
                onClick={() => handleHostAction('finish')}
                className="cv-btn-secondary border-cv-gold/60 py-1.5 text-[10px] text-cv-gold"
              >
                PLAYING XI →
              </button>
            </>
          )}
        </div>
      </div>

      {/* 3-Column Auction Floor */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT: My Team Identity & Budget */}
        <aside className="order-2 border border-cv-border bg-cv-card p-5 lg:order-1 lg:col-span-3">
          <p className="cv-label text-cv-gold">[ YOUR FRANCHISE ]</p>
          {myTeam ? (
            <div className="mt-4 space-y-5">
              <div className="flex items-center gap-3">
                <FranchiseLogo
                  franchiseKey={myTeam.franchiseKey}
                  shortCode={myTeam.shortCode}
                  primaryColor={myTeam.primaryColor}
                  secondaryColor={myTeam.secondaryColor}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="font-heading text-sm font-bold uppercase leading-tight text-cv-ink">
                    {myTeam.franchiseName}
                  </p>
                  <p className="font-mono text-[10px] text-cv-dim">
                    {myTeam.shortCode} · {myTeam.displayName}
                  </p>
                </div>
              </div>

              <div className="border border-cv-gold/40 bg-cv-bg p-4">
                <p className="cv-label">REMAINING PURSE</p>
                <p className="mt-1 font-display text-3xl text-cv-gold">
                  {formatINR(myTeam.purseRemainingLakhs)}
                </p>
                <div className="mt-2 h-1.5 w-full bg-cv-elevated">
                  <div
                    className="h-full bg-cv-gold"
                    style={{
                      width: `${Math.min(100, (myTeam.purseRemainingLakhs / Math.max(1, myTeam.initialPurseLakhs)) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <dl className="space-y-2.5 border-t border-cv-border pt-4 font-mono text-[11px]">
                <div className="flex justify-between">
                  <dt className="text-cv-dim">SQUAD</dt>
                  <dd className="text-cv-ink">{myTeam.squadCount} / {snapshot.settings.maxSquadSize}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-cv-dim">OVERSEAS</dt>
                  <dd className="text-cv-blue">{myTeam.overseasCount} / {snapshot.settings.maxOverseas}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-cv-dim">MIN RESERVE</dt>
                  <dd className="text-cv-dim">{formatINR(myTeam.minReserveLakhs)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-cv-dim">MAX BID</dt>
                  <dd className="font-bold text-cv-lime">{formatINR(myTeam.maxBidAllowedLakhs)}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="mt-3 text-xs text-cv-dim">Spectating auction floor.</p>
          )}
        </aside>

        {/* CENTER: Spotlight Player Card */}
        <section className="order-1 relative overflow-hidden border border-cv-gold/60 bg-cv-card p-6 sm:p-8 lg:order-2 lg:col-span-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-cv-gold/12 blur-[90px]"
          />

          {snapshot.phase === 'LOT_SETTLED' && snapshot.lastSettlement ? (
            <div className="relative py-12 text-center">
              <span
                className={cn(
                  'inline-block border-2 px-6 py-1.5 font-display text-2xl uppercase tracking-[0.2em]',
                  snapshot.lastSettlement.status === 'SOLD'
                    ? 'border-cv-lime bg-cv-lime text-[#080A08]'
                    : 'border-cv-border bg-cv-bg text-cv-dim',
                )}
              >
                {snapshot.lastSettlement.status}
              </span>
              <h2 className="mt-5 font-display text-3xl uppercase text-cv-ink sm:text-5xl">
                {snapshot.lastSettlement.playerName}
              </h2>
              {snapshot.lastSettlement.status === 'SOLD' && (
                <p className="mt-3 font-mono text-sm text-cv-gold">
                  {snapshot.lastSettlement.winnerFranchiseName} ·{' '}
                  {formatINR(snapshot.lastSettlement.amountLakhs || 0)}
                </p>
              )}
              <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-cv-muted">
                LOADING NEXT LOT...
              </p>
            </div>
          ) : currentLot ? (
            <div className="relative space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className={cn('border px-2 py-0.5 font-mono text-[10px] font-bold uppercase', ROLE_TAG[currentLot.role])}>
                      {currentLot.role.replace('_', ' ')}
                    </span>
                    <span className="border border-cv-border bg-cv-bg px-2 py-0.5 font-mono text-[10px] uppercase text-cv-ink">
                      {currentLot.country}
                    </span>
                    {currentLot.isOverseas && (
                      <span className="border border-cv-blue/60 bg-cv-blue/10 px-2 py-0.5 font-mono text-[10px] uppercase text-cv-blue">
                        OVERSEAS
                      </span>
                    )}
                    {currentLot.isAccelerated && (
                      <span className="border border-[#FF5A5F] bg-[#FF5A5F]/15 px-2 py-0.5 font-mono text-[10px] uppercase text-[#FF5A5F]">
                        ACCELERATED
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                    {currentLot.canonicalName}
                  </h2>
                  <p className="mt-2 font-mono text-xs text-cv-dim">
                    {currentLot.battingStyle} / {currentLot.bowlingStyle}
                  </p>
                  {currentLot.recentForm && (
                    <p className="mt-1 font-mono text-[11px] uppercase text-cv-lime">
                      {currentLot.recentForm}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 sm:flex-col">
                  <div className="border border-cv-gold bg-cv-bg px-4 py-2 text-center">
                    <p className="font-mono text-[9px] uppercase text-cv-gold">RATING</p>
                    <p className="font-display text-3xl text-cv-ink">{currentLot.rating}</p>
                  </div>
                  <div className="border border-cv-border bg-cv-bg px-4 py-2 text-center">
                    <p className="font-mono text-[9px] uppercase text-cv-dim">BASE</p>
                    <p className="font-mono text-sm font-bold text-cv-ink">
                      {formatINR(currentLot.basePriceLakhs)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border border-cv-gold/40 bg-cv-bg p-5">
                <p className="cv-label text-cv-gold">
                  {snapshot.currentBidderUserId ? 'CURRENT HIGHEST BID' : 'OPENING FLOOR PRICE'}
                </p>
                <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                  <p className="font-display text-4xl text-cv-gold sm:text-5xl">
                    {formatINR(
                      snapshot.currentBidderUserId
                        ? snapshot.currentBidLakhs
                        : currentLot.basePriceLakhs,
                    )}
                  </p>
                  <p className="font-mono text-xs uppercase text-cv-ink">
                    {snapshot.currentBidderName ? (
                      <>HELD BY <span className="text-cv-lime">{snapshot.currentBidderName}</span></>
                    ) : (
                      <span className="text-cv-muted">NO BIDS YET</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* RIGHT: Timer, Bid Console & Feed */}
        <aside className="order-3 flex flex-col gap-4 lg:col-span-3">
          <div className="space-y-4 border border-cv-border bg-cv-card p-5">
            <CountdownTimer
              deadlineIso={snapshot.bidDeadlineAt}
              serverNowIso={snapshot.serverNow}
              totalSeconds={snapshot.settings.bidTimerSeconds}
              warningSeconds={5}
              label={snapshot.status === 'PAUSED' ? 'PAUSED' : 'HAMMER TIMER'}
            />

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={bidding || Boolean(canBidReason)}
                onClick={() => placeBid(snapshot.nextMinimumBidLakhs)}
                className="cv-btn-primary w-full py-4 text-sm"
              >
                <Gavel className="h-4 w-4" />
                BID {formatINR(snapshot.nextMinimumBidLakhs)}
              </button>
              <button
                type="button"
                disabled={
                  bidding ||
                  Boolean(canBidReason) ||
                  snapshot.nextMinimumBidLakhs + snapshot.currentBidIncrementLakhs >
                    (myTeam?.maxBidAllowedLakhs ?? 0)
                }
                onClick={() =>
                  placeBid(snapshot.nextMinimumBidLakhs + snapshot.currentBidIncrementLakhs)
                }
                className="cv-btn-secondary w-full py-3 text-[11px]"
              >
                JUMP {formatINR(snapshot.nextMinimumBidLakhs + snapshot.currentBidIncrementLakhs)}
              </button>
              <p className="text-center font-mono text-[10px] uppercase text-cv-gold">
                {canBidReason || `INCREMENT: +${formatINR(snapshot.currentBidIncrementLakhs)}`}
              </p>
            </div>
          </div>

          <div className="flex-1 border border-cv-border bg-cv-card">
            <div className="border-b border-cv-border px-4 py-2.5">
              <span className="cv-label text-cv-ink">BID HISTORY</span>
            </div>
            <div className="max-h-52 divide-y divide-cv-border overflow-y-auto">
              {snapshot.recentBids.length === 0 ? (
                <p className="p-4 text-xs text-cv-muted">No bids placed yet.</p>
              ) : (
                snapshot.recentBids.map((b) => (
                  <div key={b.id} className="flex items-center justify-between px-4 py-2 font-mono text-[10px]">
                    <span className="truncate text-cv-ink">
                      <strong className="text-cv-gold">{b.franchiseShortCode}</strong> {b.playerName}
                    </span>
                    <span className="shrink-0 font-bold text-cv-lime">
                      {formatINR(b.amountLakhs)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* BOTTOM: Participating Teams Strip */}
      <div className="border border-cv-border bg-cv-surface p-4">
        <p className="cv-label mb-3">PARTICIPATING FRANCHISES ({snapshot.teams.length})</p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {snapshot.teams.map((t) => (
            <div
              key={t.teamId}
              className={cn(
                'border p-3 transition',
                t.userId === snapshot.currentBidderUserId
                  ? 'border-cv-gold bg-cv-gold/10'
                  : t.userId === currentUserId
                    ? 'border-cv-lime/60 bg-cv-lime/5'
                    : 'border-cv-border bg-cv-card',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <FranchiseLogo
                    franchiseKey={t.franchiseKey}
                    shortCode={t.shortCode}
                    primaryColor={t.primaryColor}
                    secondaryColor={t.secondaryColor}
                    size="xs"
                  />
                  <div className="min-w-0">
                    <p className="font-heading text-[11px] font-bold uppercase leading-tight text-cv-ink">
                      {t.franchiseName}
                    </p>
                    <p className="font-mono text-[9px] text-cv-muted">{t.shortCode}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs font-bold text-cv-gold">
                  {formatINR(t.purseRemainingLakhs)}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-[9px] uppercase text-cv-dim">
                SQ {t.squadCount}/{snapshot.settings.maxSquadSize} · OS {t.overseasCount}/{snapshot.settings.maxOverseas}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
