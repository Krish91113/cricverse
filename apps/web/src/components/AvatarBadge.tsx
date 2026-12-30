'use client';

import { cn } from '@/lib/cn';
import { getAvatarMeta } from '@/lib/format';

interface AvatarBadgeProps {
  avatar: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const ACCENTS = [
  'bg-cv-lime text-[#080A08] border-cv-lime',
  'bg-cv-gold text-[#080A08] border-cv-gold',
  'bg-cv-blue text-[#080A08] border-cv-blue',
  'bg-cv-elevated text-cv-lime border-cv-lime/70',
  'bg-cv-elevated text-cv-gold border-cv-gold/70',
  'bg-cv-elevated text-cv-ink border-cv-border',
];

export function AvatarBadge({ avatar, name, size = 'md', className }: AvatarBadgeProps) {
  const meta = getAvatarMeta(avatar);
  const idx = Math.abs(
    (avatar || 'a').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0),
  ) % ACCENTS.length;
  const initial = (name?.trim()?.[0] || meta.glyph[0]).toUpperCase();

  const sizes = {
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-sm',
    lg: 'h-12 w-12 text-lg',
    xl: 'h-20 w-20 text-3xl',
  };

  return (
    <div
      title={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center border font-display uppercase leading-none',
        ACCENTS[idx],
        sizes[size],
        className,
      )}
    >
      {initial}
    </div>
  );
}
