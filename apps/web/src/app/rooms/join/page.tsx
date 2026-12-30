'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { RoomView } from '@cricverse/shared-types';
import { LogIn } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

function JoinRoomInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const initialCode = (searchParams.get('code') || '').toUpperCase();
  const [code, setCode] = useState(initialCode);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      const next = `/rooms/join${initialCode ? `?code=${encodeURIComponent(initialCode)}` : ''}`;
      router.replace(`/auth?next=${encodeURIComponent(next)}`);
    }
  }, [loading, user, router, initialCode]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoining(true);
    try {
      const room = await apiFetch<RoomView>('/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      toast(`Joined room ${room.code}.`, 'success');
      router.push(`/rooms/${room.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to join room.', 'error');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="border border-cv-border bg-cv-card p-8">
        <p className="cv-label text-cv-lime">[ ACCESS // PRIVATE ROOM ]</p>
        <h1 className="mt-2 font-display text-3xl uppercase text-cv-ink">
          JOIN WITH <span className="text-cv-lime">CODE.</span>
        </h1>
        <p className="mt-2 text-xs text-cv-dim">
          Enter the 6-character code shared by your room host.
        </p>

        <form onSubmit={handleJoin} className="mt-6 space-y-4">
          <input
            type="text"
            required
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="CV7K9M"
            aria-label="Room Code"
            className="cv-input py-4 text-center font-mono text-3xl font-bold tracking-[0.35em] uppercase text-cv-lime"
          />
          <button
            type="submit"
            disabled={joining || code.length < 4}
            className="cv-btn-primary w-full py-3.5"
          >
            <LogIn className="h-4 w-4" />
            {joining ? 'JOINING...' : 'ENTER WAITING LOBBY'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function JoinRoomPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="py-12 text-center font-mono text-xs text-cv-dim">LOADING...</div>}>
        <JoinRoomInner />
      </Suspense>
    </AppShell>
  );
}
