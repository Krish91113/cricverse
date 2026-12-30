'use client';

import { Wifi, WifiOff } from 'lucide-react';
import { cn } from '@/lib/cn';

export function ConnectionBadge({ connected }: { connected: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]',
        connected
          ? 'border-cv-lime/50 bg-cv-lime/10 text-cv-lime'
          : 'border-cv-gold/50 bg-cv-gold/10 text-cv-gold',
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          connected ? 'animate-cv-pulse bg-cv-lime' : 'bg-cv-gold',
        )}
      />
      {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
      {connected ? 'LIVE' : 'SYNCING'}
    </span>
  );
}
