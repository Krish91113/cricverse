'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AUCTION_FRANCHISES } from '@cricverse/game-rules';
import type { AuctionSettings, NameChainSettings, RoomView } from '@cricverse/shared-types';
import {
  Check,
  Copy,
  Crown,
  Link as LinkIcon,
  Lock,
  LogOut,
  Play,
  Unlock,
  UserX,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AvatarBadge } from '@/components/AvatarBadge';
import { ConnectionBadge } from '@/components/ConnectionBadge';
import { FranchiseLogo } from '@/components/FranchiseLogo';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';
import { formatINR } from '@/lib/format';
import { getSocket } from '@/lib/socket';

export default function WaitingRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [room, setRoom] = useState<RoomView | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/auth?next=${encodeURIComponent(`/rooms/${roomId}`)}`);
    }
  }, [loading, user, router, roomId]);

  useEffect(() => {
    if (!user || !roomId) return;

    let mounted = true;
    apiFetch<RoomView>(`/rooms/${roomId}`)
      .then((initial) => {
        if (!mounted) return;
        setRoom(initial);
        if (initial.activeMatchId && initial.status === 'IN_PROGRESS') {
          router.replace(`/matches/${initial.activeMatchId}`);
        }
      })
      .catch((err) => {
        toast(err instanceof Error ? err.message : 'Room not found.', 'error');
        router.replace('/lobby');
      });

    const socket = getSocket();
    if (!socket) return;

    let retryTimer: number | null = null;
    let retryCount = 0;

    const joinRoomSocket = () => {
      setConnected(socket.connected);
      socket.emit('room:join', { roomId }, (res) => {
        if (!mounted) return;
        if (res.ok && res.data) {
          retryCount = 0;
          setRoom(res.data);
          if (res.data.activeMatchId && res.data.status === 'IN_PROGRESS') {
            router.replace(`/matches/${res.data.activeMatchId}`);
          }
          return;
        }
        // Retry promptly if an edge timing glitch occurred instead of silently dropping updates
        if (retryCount < 4) {
          retryCount += 1;
          retryTimer = window.setTimeout(() => {
            if (mounted && socket.connected) joinRoomSocket();
          }, 300 * retryCount);
        } else if (res.error?.message) {
          toast(res.error.message, 'error');
        }
      });
    };

    const handleConnect = () => {
      setConnected(true);
      joinRoomSocket();
    };

    const handleDisconnect = () => setConnected(false);
    const handleRoomState = (updated: RoomView) => {
      if (updated.id === roomId && mounted) setRoom(updated);
    };
    const handlePlayerReady = (payload: { roomId: string; userId: string; isReady: boolean }) => {
      if (payload.roomId !== roomId || !mounted) return;
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              players: prev.players.map((p) =>
                p.userId === payload.userId ? { ...p, isReady: payload.isReady } : p,
              ),
            }
          : prev,
      );
    };
    const handlePresence = (payload: {
      roomId: string;
      userId: string;
      status: 'CONNECTED' | 'DISCONNECTED';
    }) => {
      if (payload.roomId !== roomId || !mounted) return;
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              players: prev.players.map((p) =>
                p.userId === payload.userId ? { ...p, connectionStatus: payload.status } : p,
              ),
            }
          : prev,
      );
    };
    const handleMatchStarted = (payload: { roomId: string; matchId: string }) => {
      if (payload.roomId === roomId) router.push(`/matches/${payload.matchId}`);
    };
    const handleKicked = (payload: { roomId: string; reason: string }) => {
      if (payload.roomId === roomId) {
        toast(payload.reason, 'error');
        router.push('/lobby');
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && socket.connected) {
        joinRoomSocket();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('room:state', handleRoomState);
    socket.on('room:player-ready', handlePlayerReady);
    socket.on('room:presence', handlePresence);
    socket.on('match:started', handleMatchStarted);
    socket.on('room:kicked', handleKicked);
    document.addEventListener('visibilitychange', handleVisibility);
    if (socket.connected) handleConnect();

    return () => {
      mounted = false;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room:state', handleRoomState);
      socket.off('room:player-ready', handlePlayerReady);
      socket.off('room:presence', handlePresence);
      socket.off('match:started', handleMatchStarted);
      socket.off('room:kicked', handleKicked);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, roomId, router, toast]);

  if (!room || !user) {
    return (
      <AppShell>
        <div className="py-24 text-center font-mono text-xs uppercase tracking-widest text-cv-dim">
          CONNECTING TO WAITING LOBBY...
        </div>
      </AppShell>
    );
  }

  const me = room.players.find((p) => p.userId === user.id);
  const isHost = room.hostUserId === user.id;
  const minMet = room.players.length >= room.minPlayers;
  const othersReady = room.players.filter((p) => !p.isHost).every((p) => p.isReady);
  const canStart = isHost && minMet && othersReady && room.status === 'WAITING';
  const isAuction = room.gameKey === 'auction';

  const copyValue = async (type: 'code' | 'link') => {
    const val =
      type === 'code'
        ? room.code
        : `${window.location.origin}/rooms/join?code=${room.code}`;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(type);
      toast(type === 'code' ? 'Room code copied.' : 'Invite URL copied.', 'success');
      setTimeout(() => setCopied(null), 1800);
    } catch {
      toast('Copy failed.', 'error');
    }
  };

  const toggleReady = () => {
    const nextReady = !(me?.isReady);
    // Instant local feedback while server confirms
    setRoom((prev) =>
      prev
        ? {
            ...prev,
            players: prev.players.map((p) =>
              p.userId === user.id ? { ...p, isReady: nextReady } : p,
            ),
          }
        : prev,
    );
    getSocket()?.emit('room:ready', { roomId: room.id, isReady: nextReady }, (res) => {
      if (res.ok && res.data) {
        setRoom(res.data);
      } else {
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                players: prev.players.map((p) =>
                  p.userId === user.id ? { ...p, isReady: !nextReady } : p,
                ),
              }
            : prev,
        );
        toast(res.error?.message || 'Failed to update ready state.', 'error');
      }
    });
  };
  const selectFranchise = (franchiseKey: string) => {
    getSocket()?.emit('room:select-franchise', { roomId: room.id, franchiseKey }, (res) => {
      if (!res.ok) toast(res.error?.message || 'Franchise unavailable.', 'error');
    });
  };
  const toggleLock = () => {
    getSocket()?.emit('room:lock', { roomId: room.id, locked: !room.locked }, (res) => {
      if (!res.ok) toast(res.error?.message || 'Failed.', 'error');
    });
  };
  const kickPlayer = (targetUserId: string) => {
    getSocket()?.emit('room:kick', { roomId: room.id, targetUserId }, (res) => {
      if (!res.ok) toast(res.error?.message || 'Failed.', 'error');
    });
  };
  const handleLeave = () => {
    getSocket()?.emit('room:leave', { roomId: room.id }, () => router.push('/lobby'));
  };
  const handleStart = () => {
    setStarting(true);
    getSocket()?.emit('match:start', { roomId: room.id }, (res) => {
      setStarting(false);
      if (!res.ok) toast(res.error?.message || 'Could not start match.', 'error');
      else if (res.data?.matchId) router.push(`/matches/${res.data.matchId}`);
    });
  };

  const ncSettings = !isAuction ? (room.settings as NameChainSettings) : null;
  const aucSettings = isAuction ? (room.settings as AuctionSettings) : null;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Status Banner */}
        <div className="border border-cv-border bg-cv-card p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em]',
                    isAuction
                      ? 'border-cv-gold bg-cv-gold/10 text-cv-gold'
                      : 'border-cv-lime bg-cv-lime/10 text-cv-lime',
                  )}
                >
                  {room.gameName}
                </span>
                <ConnectionBadge connected={connected} />
                {room.locked && (
                  <span className="inline-flex items-center gap-1 border border-cv-gold/50 px-2 py-0.5 font-mono text-[10px] uppercase text-cv-gold">
                    <Lock className="h-3 w-3" /> LOCKED
                  </span>
                )}
              </div>
              <p className="mt-3 font-display text-2xl uppercase text-cv-ink sm:text-3xl">
                {canStart ? 'READY FOR KICKOFF.' : 'WAITING FOR YOUR RIVALS...'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="border border-cv-lime bg-cv-bg px-4 py-1.5 font-mono text-2xl font-bold tracking-[0.26em] text-cv-lime">
                  {room.code}
                </span>
                <button type="button" onClick={() => copyValue('code')} className="cv-btn-secondary py-2">
                  {copied === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  CODE
                </button>
                <button type="button" onClick={() => copyValue('link')} className="cv-btn-secondary py-2">
                  {copied === 'link' ? <Check className="h-3.5 w-3.5" /> : <LinkIcon className="h-3.5 w-3.5" />}
                  INVITE LINK
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {isHost && (
                <button type="button" onClick={toggleLock} className="cv-btn-secondary">
                  {room.locked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {room.locked ? 'UNLOCK' : 'LOCK'}
                </button>
              )}
              <button
                type="button"
                onClick={handleLeave}
                className="cv-btn-secondary text-[#FF5A5F] hover:border-[#FF5A5F]"
              >
                <LogOut className="h-4 w-4" /> LEAVE
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Players */}
            <div className="border border-cv-border bg-cv-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-cv-border pb-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-cv-ink">
                  <Users className="h-4 w-4 text-cv-lime" />
                  SLOTS ({room.players.length}/{room.maxPlayers})
                </span>
                <span className="font-mono text-[10px] uppercase text-cv-muted">
                  MIN {room.minPlayers} REQUIRED
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {room.players.map((p) => {
                  const franchise = AUCTION_FRANCHISES.find((f) => f.key === p.franchiseKey);
                  const ready = p.isReady || p.isHost;
                  return (
                    <div
                      key={p.id}
                      className={cn(
                        'flex items-center justify-between border p-3.5',
                        ready
                          ? 'border-cv-lime/60 bg-cv-lime/5'
                          : 'border-cv-border bg-cv-surface',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <AvatarBadge avatar={p.avatar} name={p.displayName} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-heading text-sm font-bold uppercase text-cv-ink">
                              {p.displayName}
                            </span>
                            {p.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-cv-gold" />}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] uppercase">
                            <span className={cn('inline-flex items-center gap-1', ready ? 'text-cv-lime' : 'text-cv-dim')}>
                              {ready && <span className="h-1.5 w-1.5 animate-cv-pulse rounded-full bg-cv-lime" />}
                              {p.isHost ? 'HOST' : p.isReady ? 'READY' : 'WAITING'}
                            </span>
                            <span className="text-cv-muted">·</span>
                            <span className={p.connectionStatus === 'CONNECTED' ? 'text-cv-ink' : 'text-cv-gold'}>
                              {p.connectionStatus === 'CONNECTED' ? 'ONLINE' : 'OFFLINE'}
                            </span>
                          </div>
                          {franchise && (
                            <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] text-cv-gold">
                              <FranchiseLogo franchiseKey={franchise.key} shortCode={franchise.shortCode} size="xs" className="h-4 w-4" />
                              {franchise.name}
                            </p>
                          )}
                        </div>
                      </div>
                      {isHost && !p.isHost && (
                        <button
                          type="button"
                          onClick={() => kickPlayer(p.userId)}
                          aria-label={`Remove ${p.displayName}`}
                          className="p-1.5 text-cv-muted hover:text-[#FF5A5F]"
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Franchise selector */}
            {isAuction && (
              <div className="border border-cv-border bg-cv-card p-5">
                <p className="cv-label mb-1 text-cv-gold">[ AUCTION // SELECT FRANCHISE ]</p>
                <p className="mb-4 text-xs text-cv-dim">
                  Pick your team with full IPL names and custom crest logos. One participant per franchise.
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {AUCTION_FRANCHISES.map((fr) => {
                    const owner = room.players.find((p) => p.franchiseKey === fr.key);
                    const isMine = owner?.userId === user.id;
                    const taken = Boolean(owner && !isMine);
                    return (
                      <button
                        key={fr.key}
                        type="button"
                        disabled={taken}
                        onClick={() => selectFranchise(fr.key)}
                        className={cn(
                          'flex items-center gap-3 border p-3 text-left transition',
                          isMine
                            ? 'border-cv-gold bg-cv-gold/10'
                            : taken
                              ? 'cursor-not-allowed border-cv-border/40 bg-cv-bg opacity-45'
                              : 'border-cv-border bg-cv-surface hover:border-cv-gold/60',
                        )}
                      >
                        <FranchiseLogo
                          franchiseKey={fr.key}
                          shortCode={fr.shortCode}
                          primaryColor={fr.primaryColor}
                          secondaryColor={fr.secondaryColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-heading text-xs font-bold uppercase text-cv-ink">
                            {fr.name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-cv-dim">
                            {isMine ? 'YOUR PICK' : taken ? owner?.displayName : `${fr.shortCode} · ${fr.tagline}`}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Rules & Start */}
          <div className="lg:col-span-4">
            <div className="border border-cv-border bg-cv-card p-5 space-y-4">
              <p className="cv-label text-cv-ink">MATCH RULES</p>
              {ncSettings && (
                <dl className="space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between"><dt className="text-cv-dim">MODE</dt><dd className="text-cv-lime">{ncSettings.mode}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">FIRST TURN</dt><dd>{ncSettings.initialTurnSeconds}S</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">TURN TIMER</dt><dd>{ncSettings.turnSeconds}S</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">LIVES</dt><dd>{ncSettings.mode === 'POINTS' ? 'UNLIMITED' : ncSettings.startingLives}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">MAX ROUNDS</dt><dd>{ncSettings.maxRounds}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">INVALID</dt><dd>{ncSettings.invalidAnswerBehavior}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">TYPO MATCH</dt><dd className={ncSettings.allowTypoTolerance ? 'text-cv-lime' : 'text-cv-muted'}>{ncSettings.allowTypoTolerance ? 'ON' : 'STRICT'}</dd></div>
                </dl>
              )}
              {aucSettings && (
                <dl className="space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between"><dt className="text-cv-dim">MODE</dt><dd className="text-cv-gold">{aucSettings.mode}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">PURSE</dt><dd>{formatINR(aucSettings.purseLakhs)}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">SQUAD</dt><dd>{aucSettings.minSquadSize}–{aucSettings.maxSquadSize}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">MAX OVERSEAS</dt><dd>{aucSettings.maxOverseas}</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">BID TIMER</dt><dd>{aucSettings.bidTimerSeconds}S</dd></div>
                  <div className="flex justify-between"><dt className="text-cv-dim">LEGENDS</dt><dd>{aucSettings.includeLegends ? 'ON' : 'OFF'}</dd></div>
                </dl>
              )}

              <div className="border-t border-cv-border pt-4 space-y-2.5">
                {!isHost && (
                  <button
                    type="button"
                    onClick={toggleReady}
                    className={me?.isReady ? 'cv-btn-secondary w-full py-3' : 'cv-btn-primary w-full py-3'}
                  >
                    {me?.isReady ? 'CANCEL READY' : 'MARK READY'}
                  </button>
                )}
                {isHost && (
                  <>
                    <button
                      type="button"
                      disabled={!canStart || starting}
                      onClick={handleStart}
                      className={isAuction ? 'cv-btn-gold w-full py-3.5' : 'cv-btn-primary w-full py-3.5'}
                    >
                      <Play className="h-4 w-4" />
                      {starting ? 'LAUNCHING...' : 'START MATCH'}
                    </button>
                    {!minMet && (
                      <p className="text-center font-mono text-[10px] uppercase text-cv-gold">
                        NEED {room.minPlayers - room.players.length} MORE PLAYER(S)
                      </p>
                    )}
                    {minMet && !othersReady && (
                      <p className="text-center font-mono text-[10px] uppercase text-cv-gold">
                        WAITING FOR ALL PLAYERS READY
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
