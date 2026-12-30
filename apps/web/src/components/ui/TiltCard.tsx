'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  accent?: 'lime' | 'gold' | 'blue';
}

export function TiltCard({ children, className, accent = 'lime' }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [style, setStyle] = useState<{ transform: string; bg: string }>({
    transform: 'perspective(900px) rotateX(0deg) rotateY(0deg)',
    bg: 'transparent',
  });

  const glowColor =
    accent === 'gold'
      ? 'rgba(255, 181, 71, 0.12)'
      : accent === 'blue'
        ? 'rgba(107, 140, 255, 0.14)'
        : 'rgba(200, 255, 69, 0.11)';

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 7;
    const rotateX = (0.5 - y) * 7;
    setStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`,
      bg: `radial-gradient(380px circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, ${glowColor}, transparent 62%)`,
    });
  };

  const onLeave = () => {
    setStyle({
      transform: 'perspective(900px) rotateX(0deg) rotateY(0deg)',
      bg: 'transparent',
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ transform: style.transform }}
      className={cn(
        'relative overflow-hidden transition-transform duration-200 ease-out will-change-transform',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        style={{ background: style.bg }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
