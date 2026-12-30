export function formatINR(lakhs: number): string {
  if (lakhs >= 100) {
    const crores = lakhs / 100;
    const text = Number.isInteger(crores)
      ? crores.toString()
      : crores.toFixed(2).replace(/\.?0+$/, '');
    return `₹${text} Cr`;
  }
  return `₹${lakhs} L`;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function makeIdempotencyKey(prefix = 'act'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export const AVATAR_OPTIONS = [
  { id: 'cricket-ball', label: 'Crimson Ball', glyph: 'CB', gradient: 'from-rose-500 to-red-700' },
  { id: 'bat', label: 'Willow Bat', glyph: 'WB', gradient: 'from-amber-400 to-orange-600' },
  { id: 'stumps', label: 'Golden Stumps', glyph: 'GS', gradient: 'from-yellow-300 to-amber-500' },
  { id: 'trophy', label: 'Arena Trophy', glyph: 'AT', gradient: 'from-emerald-400 to-teal-600' },
  { id: 'helmet', label: 'Keeper Helmet', glyph: 'KH', gradient: 'from-sky-400 to-blue-600' },
  { id: 'gloves', label: 'Strike Gloves', glyph: 'SG', gradient: 'from-violet-400 to-purple-700' },
  { id: 'pitch', label: 'Pitch Master', glyph: 'PM', gradient: 'from-teal-400 to-cyan-600' },
  { id: 'flame', label: 'Power Six', glyph: 'P6', gradient: 'from-orange-400 to-rose-600' },
] as const;

export function getAvatarMeta(id: string | undefined) {
  return AVATAR_OPTIONS.find((a) => a.id === id) ?? AVATAR_OPTIONS[0];
}
