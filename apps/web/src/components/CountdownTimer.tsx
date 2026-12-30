'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

interface CountdownTimerProps {
  deadlineIso: string | null;
  serverNowIso?: string | null;
  totalSeconds: number;
  warningSeconds?: number;
  label?: string;
  compact?: boolean;
  variant?: 'bar' | 'radial';
}

export function CountdownTimer({
  deadlineIso,
  serverNowIso,
  totalSeconds,
  warningSeconds = 10,
  label,
  compact = false,
  variant = 'bar',
}: CountdownTimerProps) {
  const [remainingSec, setRemainingSec] = useState<number>(totalSeconds);

  useEffect(() => {
    if (!deadlineIso) {
      setRemainingSec(0);
      return;
    }
    const serverOffsetMs = serverNowIso
      ? new Date(serverNowIso).getTime() - Date.now()
      : 0;
    const deadlineMs = new Date(deadlineIso).getTime();

    const update = () => {
      const approxServerNow = Date.now() + serverOffsetMs;
      setRemainingSec(Math.max(0, (deadlineMs - approxServerNow) / 1000));
    };

    update();
    const id = window.setInterval(update, 100);
    return () => window.clearInterval(id);
  }, [deadlineIso, serverNowIso]);

  const rounded = Math.ceil(remainingSec);
  const pct = totalSeconds > 0 ? Math.min(1, Math.max(0, remainingSec / totalSeconds)) : 0;
  const isWarning = deadlineIso !== null && rounded <= warningSeconds && rounded > 0;
  const isDanger = deadlineIso !== null && rounded <= Math.max(5, Math.floor(warningSeconds / 2));

  const strokeColor = isDanger ? '#FF5A5F' : isWarning ? '#FFB547' : '#C8FF45';

  if (variant === 'radial') {
    const size = 108;
    const stroke = 7;
    const r = (size - stroke) / 2;
    const circumference = 2 * Math.PI * r;
    const dashOffset = circumference * (1 - (deadlineIso ? pct : 0));

    return (
      <div className="relative inline-flex items-center justify-center">
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#20251E"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="butt"
            className="transition-[stroke-dashoffset] duration-100 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={cn(
              'font-mono text-2xl font-bold tabular-nums',
              isDanger ? 'text-[#FF5A5F]' : isWarning ? 'text-cv-gold' : 'text-cv-lime',
            )}
          >
            {deadlineIso ? `${rounded}s` : '--'}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-cv-dim">
            {label || 'TIME'}
          </span>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 border px-3.5 py-2 font-mono text-lg font-bold tabular-nums',
          isDanger
            ? 'border-[#FF5A5F] bg-[#FF5A5F]/15 text-[#FF5A5F]'
            : isWarning
              ? 'border-cv-gold bg-cv-gold/15 text-cv-gold'
              : 'border-cv-lime/70 bg-cv-lime/10 text-cv-lime',
        )}
      >
        <span>{deadlineIso ? `${rounded}s` : '--'}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="cv-label">{label || 'TIMER'}</span>
        <span
          className={cn(
            'font-mono text-2xl font-bold tabular-nums leading-none',
            isDanger ? 'text-[#FF5A5F]' : isWarning ? 'text-cv-gold' : 'text-cv-lime',
          )}
        >
          {deadlineIso ? `${String(rounded).padStart(2, '0')}S` : '--'}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden border border-cv-border bg-cv-bg">
        <div
          className="h-full transition-[width] duration-100 ease-linear"
          style={{
            width: `${deadlineIso ? pct * 100 : 0}%`,
            backgroundColor: strokeColor,
          }}
        />
      </div>
    </div>
  );
}
