'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AnyMatchSnapshot, AuctionSnapshot, NameChainSnapshot } from '@cricverse/shared-types';
import { AppShell } from '@/components/AppShell';
import { AuctionBoard } from '@/components/AuctionBoard';
import { MatchResults } from '@/components/MatchResults';
import { NameChainBoard } from '@/components/NameChainBoard';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { getSocket } from '@/lib/socket';

export default function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [snapshot, setSnapshot] = useState<AnyMatchSnapshot | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/auth?next=${encodeURIComponent(`/matches/${matchId}`)}`);
    }
  }, [loading, user, router, matchId]);

  useEffect(() => {
    if (!user || !matchId) return;
    let mounted = true;

    apiFetch<AnyMatchSnapshot>(`/matches/${matchId}`)
      .then((snap) => {
        if (mounted) setSnapshot(snap);
      })
      .catch((err) => {
        toast(err instanceof Error ? err.message : 'Unable to load match.', 'error');
        router.replace('/lobby');
      });

    const socket = getSocket();
    if (!socket) return;

    const requestSnapshot = () => {
      setConnected(true);
      socket.emit('match:request-snapshot', { matchId }, (res) => {
        if (res.ok && res.data && mounted) {
          setSnapshot(res.data);
        }
      });
    };

    const onDisconnect = () => setConnected(false);
    const onMatchState = (next: AnyMatchSnapshot) => {
      if (next.matchId === matchId && mounted) {
        setSnapshot(next);
      }
    };
    const onPlayerEliminated = (payload: { matchId: string; displayName: string }) => {
      if (payload.matchId === matchId) {
        toast(`${payload.displayName} has been eliminated!`, 'info');
      }
    };
    const onSold = (payload: {
      matchId: string;
      playerName: string;
      winnerFranchiseName: string;
    }) => {
      if (payload.matchId === matchId) {
        toast(`${payload.playerName} SOLD to ${payload.winnerFranchiseName}!`, 'success');
      }
    };

    socket.on('connect', requestSnapshot);
    socket.on('disconnect', onDisconnect);
    socket.on('match:state', onMatchState);
    socket.on('match:player-eliminated', onPlayerEliminated);
    socket.on('auction:player-sold', onSold);

    if (socket.connected) requestSnapshot();

    return () => {
      mounted = false;
      socket.off('connect', requestSnapshot);
      socket.off('disconnect', onDisconnect);
      socket.off('match:state', onMatchState);
      socket.off('match:player-eliminated', onPlayerEliminated);
      socket.off('auction:player-sold', onSold);
    };
  }, [user, matchId, router, toast]);

  if (!snapshot || !user) {
    return (
      <AppShell>
        <div className="py-24 text-center font-mono text-xs uppercase tracking-widest text-cv-lime">
          SYNCING LIVE MATCH STATE...
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {snapshot.status === 'COMPLETED' && snapshot.result ? (
        <MatchResults result={snapshot.result} currentUserId={user.id} />
      ) : snapshot.gameKey === 'name-chain' ? (
        <NameChainBoard
          snapshot={snapshot as NameChainSnapshot}
          currentUserId={user.id}
          connected={connected}
        />
      ) : (
        <AuctionBoard
          snapshot={snapshot as AuctionSnapshot}
          currentUserId={user.id}
          connected={connected}
        />
      )}
    </AppShell>
  );
}
