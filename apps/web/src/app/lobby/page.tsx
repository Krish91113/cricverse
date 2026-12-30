'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { GameSummary, RoomView } from '@cricverse/shared-types';
import { ArrowRight, Gavel, Link2, LogIn, Plus, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function LobbyPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [games, setGames] = useState<GameSummary[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    apiFetch<GameSummary[]>('/games')
      .then(setGames)
      .catch(() => {
        toast('Could not load game catalog. Verify the API is running.', 'error');
      });
  }, [toast]);

  const handleQuickJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(
        `/auth?next=${encodeURIComponent(`/rooms/join?code=${joinCode.trim().toUpperCase()}`)}`,
      );
      return;
    }
    const clean = joinCode.trim().toUpperCase();
    if (clean.length < 4) {
      toast('Enter a valid room code.', 'error');
      return;
    }
    setJoining(true);
    try {
      const room = await apiFetch<RoomView>('/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ code: clean }),
      });
      router.push(`/rooms/${room.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to join room.', 'error');
    } finally {
      setJoining(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 border-b border-cv-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="cv-label text-cv-lime">[ LIVE // LOBBY ]</p>
            <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
              MULTIPLAYER <span className="text-cv-lime">ARENA.</span>
            </h1>
          </div>
          <div className="flex gap-2">
            <Link href="/games" className="cv-btn-secondary">ALL GAMES</Link>
            <Link href="/rooms/create" className="cv-btn-primary">
              <Plus className="h-4 w-4" /> CREATE ROOM
            </Link>
          </div>
        </div>

        {/* Join by code */}
        <form onSubmit={handleQuickJoin} className="flex flex-col gap-3 border border-cv-border bg-cv-card p-4 sm:flex-row">
          <input
            type="text"
            maxLength={8}
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ENTER 6-CHAR ROOM CODE (E.G. CV7K9M)"
            aria-label="Room code"
            className="cv-input flex-1 font-mono text-base font-bold tracking-[0.25em] uppercase"
          />
          <button type="submit" disabled={joining} className="cv-btn-primary px-7">
            <LogIn className="h-4 w-4" />
            {joining ? 'JOINING...' : 'JOIN ROOM'}
          </button>
        </form>

        {/* Active Live Games */}
        <div className="grid gap-6 md:grid-cols-2">
          {games.map((game) => {
            const isAuction = game.key === 'auction';
            return (
              <div
                key={game.id}
                className={`flex flex-col justify-between border border-cv-border bg-cv-card p-7 transition ${
                  isAuction ? 'hover:border-cv-gold' : 'hover:border-cv-lime'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${
                        isAuction
                          ? 'border-cv-gold bg-cv-gold/10 text-cv-gold'
                          : 'border-cv-lime bg-cv-lime/10 text-cv-lime'
                      }`}
                    >
                      {isAuction ? <Gavel className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                      LIVE
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-cv-dim">
                      <Users className="h-3.5 w-3.5" /> {game.minPlayers}–{game.maxPlayers} PLAYERS
                    </span>
                  </div>
                  <h2 className="mt-5 font-display text-2xl uppercase text-cv-ink sm:text-3xl">
                    {game.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-cv-dim">{game.description}</p>
                </div>

                <div className="mt-7 border-t border-cv-border pt-4">
                  <Link
                    href={`/rooms/create?game=${game.key}`}
                    className={isAuction ? 'cv-btn-gold w-full' : 'cv-btn-primary w-full'}
                  >
                    HOST {isAuction ? 'AUCTION' : 'NAME CHAIN'} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
