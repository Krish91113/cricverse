'use client';

import { useEffect, useRef, useState } from 'react';
import type { NameChainSnapshot } from '@cricverse/shared-types';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Flame,
  Heart,
  Send,
  Skull,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { makeIdempotencyKey } from '@/lib/format';
import { getSocket } from '@/lib/socket';
import { AvatarBadge } from './AvatarBadge';
import { ConnectionBadge } from './ConnectionBadge';
import { CountdownTimer } from './CountdownTimer';
import { useToast } from './ToastProvider';

interface NameChainBoardProps {
  snapshot: NameChainSnapshot;
  currentUserId: string;
  connected: boolean;
}

export function NameChainBoard({ snapshot, currentUserId, connected }: NameChainBoardProps) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [feedbackPulse, setFeedbackPulse] = useState<'ok' | 'err' | null>(null);

  const isMyTurn = snapshot.activeUserId === currentUserId && snapshot.status === 'IN_PROGRESS';
  const activePlayer = snapshot.players.find((p) => p.userId === snapshot.activeUserId);
  const turnTotalSeconds =
    snapshot.turnNumber === 1
      ? snapshot.settings.initialTurnSeconds
      : snapshot.settings.turnSeconds;

  useEffect(() => {
    if (isMyTurn) inputRef.current?.focus();
  }, [isMyTurn, snapshot.turnNumber]);

  useEffect(() => {
    if (!snapshot.lastFeedback) return;
    setFeedbackPulse(snapshot.lastFeedback.accepted ? 'ok' : 'err');
    const id = window.setTimeout(() => setFeedbackPulse(null), 500);
    return () => window.clearTimeout(id);
  }, [snapshot.lastFeedback?.timestamp, snapshot.lastFeedback]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || submitting) return;
    const trimmed = answer.trim();
    if (!trimmed) {
      toast('Enter a cricketer name first.', 'error');
      return;
    }

    const socket = getSocket();
    if (!socket) return;
    setSubmitting(true);
    socket.emit(
      'match:submit-answer',
      {
        matchId: snapshot.matchId,
        answer: trimmed,
        idempotencyKey: makeIdempotencyKey(`nc_${snapshot.turnNumber}`),
      },
      (res) => {
        setSubmitting(false);
        if (!res.ok) {
          toast(res.error?.message || 'Submission failed.', 'error');
          return;
        }
        setAnswer('');
      },
    );
  };

  return (
    <div className="space-y-4">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-cv-border bg-cv-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="border border-cv-lime bg-cv-lime/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cv-lime">
            NAME CHAIN · {snapshot.settings.mode}
          </span>
          <span className="font-mono text-xs text-cv-dim">
            ROOM <strong className="text-cv-ink">{snapshot.roomCode}</strong>
          </span>
          <span className="font-mono text-xs text-cv-dim">
            ROUND <strong className="text-cv-ink">{snapshot.roundNumber}</strong> / TURN{' '}
            <strong className="text-cv-ink">{snapshot.turnNumber}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ConnectionBadge connected={connected} />
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="cv-btn-secondary py-1.5 text-[10px] lg:hidden"
          >
            <BookOpen className="h-3.5 w-3.5" /> RULES
          </button>
        </div>
      </div>

      {/* 3-Column Editorial Arena */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT: Players */}
        <aside className="order-2 border border-cv-border bg-cv-card lg:order-1 lg:col-span-3">
          <div className="border-b border-cv-border px-4 py-3">
            <span className="cv-label text-cv-ink">PLAYERS ({snapshot.players.length})</span>
          </div>
          <div className="divide-y divide-cv-border">
            {snapshot.players.map((p) => {
              const isTurn = p.userId === snapshot.activeUserId;
              return (
                <div
                  key={p.userId}
                  className={cn(
                    'flex items-center justify-between px-4 py-3 transition',
                    p.eliminated
                      ? 'bg-cv-bg/60 opacity-45'
                      : isTurn
                        ? 'border-l-2 border-l-cv-lime bg-cv-lime/10'
                        : '',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AvatarBadge avatar={p.avatar} name={p.displayName} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-heading text-xs font-bold uppercase text-cv-ink">
                        {p.displayName}
                        {p.userId === currentUserId && (
                          <span className="ml-1 font-mono text-[9px] text-cv-lime">YOU</span>
                        )}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px]">
                        {p.eliminated ? (
                          <span className="inline-flex items-center gap-1 text-[#FF5A5F]">
                            <Skull className="h-3 w-3" /> OUT
                          </span>
                        ) : snapshot.settings.mode !== 'POINTS' ? (
                          <span className="inline-flex items-center gap-0.5">
                            {Array.from({ length: p.lives }).map((_, idx) => (
                              <Heart key={idx} className="h-2.5 w-2.5 fill-cv-lime text-cv-lime" />
                            ))}
                            {p.lives === 0 && '0'}
                          </span>
                        ) : (
                          <span className="text-cv-dim">{p.validAnswers} OK</span>
                        )}
                        {p.streak >= 2 && !p.eliminated && (
                          <span className="inline-flex items-center gap-0.5 text-cv-gold">
                            <Flame className="h-3 w-3" />
                            {p.streak}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-base font-bold text-cv-lime">{p.score}</span>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER: Dominant Letter Challenge */}
        <section
          className={cn(
            'order-1 border bg-cv-card p-5 sm:p-7 lg:order-2 lg:col-span-6',
            isMyTurn ? 'border-cv-lime' : 'border-cv-border',
            feedbackPulse === 'err' && 'animate-cv-shake border-[#FF5A5F]',
            feedbackPulse === 'ok' && 'border-cv-lime shadow-lime',
          )}
        >
          {/* Turn & Radial Timer */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cv-border pb-5">
            <div className="flex items-center gap-3">
              {activePlayer && (
                <AvatarBadge avatar={activePlayer.avatar} name={activePlayer.displayName} size="lg" />
              )}
              <div>
                <p className="cv-label text-cv-lime">
                  {isMyTurn ? '[ YOUR MOVE ]' : '[ ACTIVE TURN ]'}
                </p>
                <p className="font-display text-2xl uppercase text-cv-ink">
                  {activePlayer?.displayName || 'WAITING'}
                </p>
              </div>
            </div>

            <CountdownTimer
              deadlineIso={snapshot.turnDeadlineAt}
              serverNowIso={snapshot.serverNow}
              totalSeconds={turnTotalSeconds}
              warningSeconds={snapshot.settings.warningSeconds}
              variant="radial"
              label="DEADLINE"
            />
          </div>

          {/* Giant Required Letter Block */}
          <div className="my-6 grid gap-4 sm:grid-cols-12">
            <div className="flex flex-col items-center justify-center border-2 border-cv-lime bg-cv-bg p-6 sm:col-span-5">
              <span className="cv-label text-cv-lime">START WITH</span>
              <span className="mt-1 font-display text-7xl leading-none text-cv-lime sm:text-8xl">
                {snapshot.requiredLetter || '*'}
              </span>
              <span className="mt-2 font-mono text-[10px] uppercase tracking-wider text-cv-muted">
                {snapshot.requiredLetter ? `LETTER "${snapshot.requiredLetter}"` : 'ANY CRICKETER'}
              </span>
            </div>

            <div className="flex flex-col justify-center border border-cv-border bg-cv-surface p-5 sm:col-span-7">
              <span className="cv-label">PREVIOUS ACCEPTED</span>
              {snapshot.lastAcceptedPlayer ? (
                <>
                  <p className="mt-2 font-display text-2xl uppercase text-cv-ink sm:text-3xl">
                    {snapshot.lastAcceptedPlayer.canonicalName}
                  </p>
                  <p className="mt-2 font-mono text-[11px] uppercase text-cv-dim">
                    BY {snapshot.lastAcceptedPlayer.answeredByName} · ENDS IN{' '}
                    <span className="font-bold text-cv-lime">
                      {snapshot.lastAcceptedPlayer.endingLetter}
                    </span>
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-cv-dim">
                  Opening delivery. Name any approved cricketer to set the chain!
                </p>
              )}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <input
              ref={inputRef}
              type="text"
              disabled={!isMyTurn || submitting}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={
                isMyTurn
                  ? snapshot.requiredLetter
                    ? `TYPE A CRICKETER STARTING WITH "${snapshot.requiredLetter}"...`
                    : 'TYPE ANY CRICKETER (E.G. ROHIT SHARMA)...'
                  : `WAITING FOR ${activePlayer?.displayName.toUpperCase() ?? 'PLAYER'}...`
              }
              autoComplete="off"
              className="cv-input py-4 font-heading text-base uppercase tracking-wide"
            />
            <button
              type="submit"
              disabled={!isMyTurn || submitting || !answer.trim()}
              className="cv-btn-primary shrink-0 px-7 py-4"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'CHECKING' : 'SUBMIT'}
            </button>
          </form>

          {/* Feedback */}
          {snapshot.lastFeedback && (
            <div
              className={cn(
                'mt-4 flex items-start gap-2.5 border px-4 py-3 text-xs',
                snapshot.lastFeedback.accepted
                  ? 'border-cv-lime bg-cv-lime/10 text-cv-ink'
                  : 'border-[#FF5A5F] bg-[#FF5A5F]/10 text-cv-ink',
              )}
            >
              {snapshot.lastFeedback.accepted ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cv-lime" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A5F]" />
              )}
              <div>
                {snapshot.lastFeedback.autoCorrected && snapshot.lastFeedback.accepted && (
                  <span className="mb-1 inline-block border border-cv-gold bg-cv-gold/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cv-gold">
                    SPELLING AUTO-CORRECTED
                  </span>
                )}
                <p className="font-medium">
                  {snapshot.lastFeedback.message}{' '}
                  <span
                    className={cn(
                      'ml-1 font-mono font-bold',
                      snapshot.lastFeedback.pointsDelta >= 0 ? 'text-cv-lime' : 'text-[#FF5A5F]',
                    )}
                  >
                    ({snapshot.lastFeedback.pointsDelta >= 0 ? '+' : ''}
                    {snapshot.lastFeedback.pointsDelta} PTS)
                  </span>
                </p>
                {snapshot.lastFeedback.suggestions.length > 0 && (
                  <p className="mt-1 font-mono text-[10px] text-cv-gold">
                    SUGGESTIONS: {snapshot.lastFeedback.suggestions.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT: Recent Chain + Rules */}
        <aside className="order-3 space-y-4 lg:col-span-3">
          <div className="border border-cv-border bg-cv-card">
            <div className="border-b border-cv-border px-4 py-3">
              <span className="cv-label text-cv-ink">RECENT CHAIN ({snapshot.usedCount})</span>
            </div>
            <div className="max-h-72 divide-y divide-cv-border overflow-y-auto">
              {snapshot.history.length === 0 ? (
                <p className="px-4 py-6 text-xs text-cv-muted">No names locked yet.</p>
              ) : (
                [...snapshot.history]
                  .reverse()
                  .slice(0, 12)
                  .map((h) => (
                    <div key={`${h.turnNumber}-${h.cricketPlayerId}`} className="px-4 py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-heading font-bold uppercase text-cv-ink">
                          {h.canonicalName}
                        </span>
                        <span className="font-mono font-bold text-cv-lime">→ {h.endingLetter}</span>
                      </div>
                      <p className="font-mono text-[10px] text-cv-muted">
                        #{h.turnNumber} · {h.displayName} · +{h.pointsDelta}
                      </p>
                    </div>
                  ))
              )}
            </div>
          </div>

          {showRules && (
            <div className="border border-cv-border bg-cv-surface p-4 font-mono text-[10px] leading-relaxed text-cv-dim">
              <p className="mb-2 text-cv-ink">SCORING PROTOCOL</p>
              <p>VALID ANSWER ........ +{snapshot.settings.scoring.validAnswer}</p>
              <p>
                FAST (≤{snapshot.settings.scoring.fastBonusThresholdSeconds}S) ......... +
                {snapshot.settings.scoring.fastBonus}
              </p>
              <p>
                {snapshot.settings.scoring.streakLength}-STREAK ............ +
                {snapshot.settings.scoring.streakBonus}
              </p>
              <p>INVALID / DUP ....... {snapshot.settings.scoring.invalidAnswer}</p>
              <p>TIMEOUT ............. {snapshot.settings.scoring.timeout}</p>
              <p>
                TYPO TOLERANCE ...... {snapshot.settings.allowTypoTolerance ? 'ON' : 'STRICT'}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
