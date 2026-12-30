'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { AuctionMode, GameKey, RoomView } from '@cricverse/shared-types';
import { ArrowRight, Gavel, Link2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';

function CreateRoomInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [gameKey, setGameKey] = useState<GameKey>(
    searchParams.get('game') === 'auction' ? 'auction' : 'name-chain',
  );
  const [maxPlayers, setMaxPlayers] = useState(10);

  // Name Chain settings
  const [ncMode, setNcMode] = useState<'LIVES' | 'SURVIVAL' | 'POINTS'>('LIVES');
  const [initialTurnSeconds, setInitialTurnSeconds] = useState<60 | 90 | 120>(60);
  const [turnSeconds, setTurnSeconds] = useState<30 | 45 | 60>(45);
  const [startingLives, setStartingLives] = useState(3);
  const [maxRounds, setMaxRounds] = useState(10);
  const [invalidBehavior, setInvalidBehavior] = useState<'LOSE_TURN' | 'KEEP_TURN'>('LOSE_TURN');
  const [allowTypoTolerance, setAllowTypoTolerance] = useState(true);

  // Auction settings
  const [auctionMode, setAuctionMode] = useState<AuctionMode>('QUICK');
  const [purseCr, setPurseCr] = useState(90);
  const [bidTimerSeconds, setBidTimerSeconds] = useState(15);
  const [includeLegends, setIncludeLegends] = useState(false);
  const [includeAccelerated, setIncludeAccelerated] = useState(true);

  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/auth?next=${encodeURIComponent(`/rooms/create?game=${gameKey}`)}`);
    }
  }, [loading, user, router, gameKey]);

  const handleModePreset = (m: AuctionMode) => {
    setAuctionMode(m);
    setPurseCr(m === 'QUICK' ? 90 : 130);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const settings =
        gameKey === 'name-chain'
          ? {
              gameKey: 'name-chain',
              minPlayers: 2,
              maxPlayers,
              mode: ncMode,
              initialTurnSeconds,
              turnSeconds,
              startingLives,
              maxRounds,
              invalidAnswerBehavior: invalidBehavior,
              allowTypoTolerance,
            }
          : {
              gameKey: 'auction',
              minPlayers: 2,
              maxPlayers,
              mode: auctionMode,
              purseLakhs: purseCr * 100,
              bidTimerSeconds,
              includeLegends,
              includeAcceleratedRound: includeAccelerated,
              impactPlayerEnabled: true,
            };

      const room = await apiFetch<RoomView>('/rooms', {
        method: 'POST',
        body: JSON.stringify({ gameKey, settings }),
      });
      toast(`Room ${room.code} created! Share the code with your squad.`, 'success');
      router.push(`/rooms/${room.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not create room.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="border-b border-cv-border pb-5">
        <p className="cv-label text-cv-lime">[ HOST // NEW ROOM ]</p>
        <h1 className="mt-2 font-display text-3xl uppercase text-cv-ink sm:text-4xl">
          CREATE PRIVATE <span className="text-cv-lime">ROOM.</span>
        </h1>
        <p className="mt-1 text-xs text-cv-dim">
          Private invite-code rooms only. Public matchmaking is scheduled for a later update.
        </p>
      </div>

      <form onSubmit={handleCreate} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setGameKey('name-chain')}
            className={cn(
              'border p-5 text-left transition',
              gameKey === 'name-chain'
                ? 'border-cv-lime bg-cv-lime/10'
                : 'border-cv-border bg-cv-card hover:border-cv-ink/40',
            )}
          >
            <Link2 className="h-5 w-5 text-cv-lime" />
            <p className="mt-3 font-display text-xl uppercase text-cv-ink">CRICKET NAME CHAIN</p>
            <p className="mt-1 text-xs text-cv-dim">Turn-based cricketer Antakshari</p>
          </button>

          <button
            type="button"
            onClick={() => setGameKey('auction')}
            className={cn(
              'border p-5 text-left transition',
              gameKey === 'auction'
                ? 'border-cv-gold bg-cv-gold/10'
                : 'border-cv-border bg-cv-card hover:border-cv-ink/40',
            )}
          >
            <Gavel className="h-5 w-5 text-cv-gold" />
            <p className="mt-3 font-display text-xl uppercase text-cv-ink">IPL AUCTION ARENA</p>
            <p className="mt-1 text-xs text-cv-dim">Live franchise bidding &amp; Playing XI</p>
          </button>
        </div>

        <div className="space-y-5 border border-cv-border bg-cv-card p-6">
          <p className="cv-label text-cv-ink">MATCH CONFIGURATION</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="maxPlayers" className="cv-label mb-1.5 block">
                Max Players (2–10)
              </label>
              <input
                id="maxPlayers"
                type="number"
                min={2}
                max={10}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Math.max(2, Math.min(10, Number(e.target.value) || 2)))}
                className="cv-input"
              />
            </div>

            {gameKey === 'name-chain' ? (
              <>
                <div>
                  <label htmlFor="ncMode" className="cv-label mb-1.5 block">Game Mode</label>
                  <select
                    id="ncMode"
                    value={ncMode}
                    onChange={(e) => setNcMode(e.target.value as 'LIVES' | 'SURVIVAL' | 'POINTS')}
                    className="cv-input"
                  >
                    <option value="LIVES">Lives (Recommended Default)</option>
                    <option value="SURVIVAL">Survival (1 Strike Out)</option>
                    <option value="POINTS">Points (No Elimination)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="initTimer" className="cv-label mb-1.5 block">First Turn Timer</label>
                  <select
                    id="initTimer"
                    value={initialTurnSeconds}
                    onChange={(e) => setInitialTurnSeconds(Number(e.target.value) as 60 | 90 | 120)}
                    className="cv-input"
                  >
                    <option value={60}>60 seconds</option>
                    <option value={90}>90 seconds</option>
                    <option value={120}>120 seconds</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="laterTimer" className="cv-label mb-1.5 block">Later Turn Timer</label>
                  <select
                    id="laterTimer"
                    value={turnSeconds}
                    onChange={(e) => setTurnSeconds(Number(e.target.value) as 30 | 45 | 60)}
                    className="cv-input"
                  >
                    <option value={30}>30 seconds</option>
                    <option value={45}>45 seconds</option>
                    <option value={60}>60 seconds</option>
                  </select>
                </div>
                {ncMode === 'LIVES' && (
                  <div>
                    <label htmlFor="lives" className="cv-label mb-1.5 block">Starting Lives</label>
                    <input
                      id="lives"
                      type="number"
                      min={1}
                      max={5}
                      value={startingLives}
                      onChange={(e) => setStartingLives(Math.max(1, Math.min(5, Number(e.target.value) || 3)))}
                      className="cv-input"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="maxRounds" className="cv-label mb-1.5 block">Max Rounds</label>
                  <input
                    id="maxRounds"
                    type="number"
                    min={2}
                    max={30}
                    value={maxRounds}
                    onChange={(e) => setMaxRounds(Math.max(2, Math.min(30, Number(e.target.value) || 10)))}
                    className="cv-input"
                  />
                </div>
                <div className="sm:col-span-2 space-y-3">
                  <div>
                    <label htmlFor="invalidRule" className="cv-label mb-1.5 block">On Invalid Answer</label>
                    <select
                      id="invalidRule"
                      value={invalidBehavior}
                      onChange={(e) => setInvalidBehavior(e.target.value as 'LOSE_TURN' | 'KEEP_TURN')}
                      className="cv-input"
                    >
                      <option value="LOSE_TURN">Apply Penalty &amp; End Turn (Default)</option>
                      <option value="KEEP_TURN">Apply Penalty &amp; Keep Turn</option>
                    </select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-cv-ink">
                    <input
                      type="checkbox"
                      checked={allowTypoTolerance}
                      onChange={(e) => setAllowTypoTolerance(e.target.checked)}
                      className="h-4 w-4 accent-[#C8FF45]"
                    />
                    Graceful Spelling Tolerance (auto-match minor typos like &quot;Virat Kholi&quot; → &quot;Virat Kohli&quot;)
                  </label>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="auctionMode" className="cv-label mb-1.5 block">Auction Mode</label>
                  <select
                    id="auctionMode"
                    value={auctionMode}
                    onChange={(e) => handleModePreset(e.target.value as AuctionMode)}
                    className="cv-input"
                  >
                    <option value="QUICK">Quick (12 squad, max 4 overseas)</option>
                    <option value="CLASSIC">Classic (18–25 squad, max 8 overseas)</option>
                    <option value="FULL">Full (18–25 squad, pause &amp; resume)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="purseCr" className="cv-label mb-1.5 block">Purse / Team (₹ Cr)</label>
                  <input
                    id="purseCr"
                    type="number"
                    min={40}
                    max={250}
                    value={purseCr}
                    onChange={(e) => setPurseCr(Math.max(40, Math.min(250, Number(e.target.value) || 130)))}
                    className="cv-input"
                  />
                </div>
                <div>
                  <label htmlFor="bidTimer" className="cv-label mb-1.5 block">Bid Timer (sec)</label>
                  <input
                    id="bidTimer"
                    type="number"
                    min={8}
                    max={45}
                    value={bidTimerSeconds}
                    onChange={(e) => setBidTimerSeconds(Math.max(8, Math.min(45, Number(e.target.value) || 15)))}
                    className="cv-input"
                  />
                </div>
                <div className="flex flex-col justify-center gap-2.5 sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-cv-ink">
                    <input
                      type="checkbox"
                      checked={includeLegends}
                      onChange={(e) => setIncludeLegends(e.target.checked)}
                      className="h-4 w-4 accent-[#FFB547]"
                    />
                    Include Retired Legends Pack
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-cv-ink">
                    <input
                      type="checkbox"
                      checked={includeAccelerated}
                      onChange={(e) => setIncludeAccelerated(e.target.checked)}
                      className="h-4 w-4 accent-[#FFB547]"
                    />
                    Enable Accelerated Round for unsold players
                  </label>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="cv-btn-secondary">
            CANCEL
          </button>
          <button
            type="submit"
            disabled={creating}
            className={gameKey === 'auction' ? 'cv-btn-gold px-7 py-3' : 'cv-btn-primary px-7 py-3'}
          >
            {creating ? 'CREATING...' : 'CREATE ROOM & GET CODE'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CreateRoomPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="py-12 text-center font-mono text-xs text-cv-dim">LOADING...</div>}>
        <CreateRoomInner />
      </Suspense>
    </AppShell>
  );
}
