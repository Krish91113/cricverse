'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { AuctionSetKey, CricketPlayerDto, PlayerRole } from '@cricverse/shared-types';
import { Activity, Database, Plus, Shield, Upload, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/ToastProvider';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';
import { formatINR } from '@/lib/format';

interface AdminMetrics {
  users: number;
  roomsCreated: number;
  matchesStarted: number;
  matchesCompleted: number;
  completionRate: number;
  activeCricketPlayers: number;
  aliasesCount: number;
}
interface AdminUserRow {
  id: string;
  email: string;
  displayName: string;
  role: string;
  disabled: boolean;
  createdAt: string;
}
interface AdminGameRow {
  id: string;
  key: string;
  name: string;
  enabled: boolean;
}
interface AdminMatchRow {
  id: string;
  roomCode: string;
  gameName: string;
  status: string;
  playerCount: number;
  winner: string | null;
  eventsCount: number;
  startedAt: string;
}

export default function AdminPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<'players' | 'matches' | 'users' | 'games'>('players');
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [players, setPlayers] = useState<CricketPlayerDto[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [games, setGames] = useState<AdminGameRow[]>([]);
  const [matches, setMatches] = useState<AdminMatchRow[]>([]);
  const [search, setSearch] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<
    Array<{ sequence: number; eventType: string; createdAt: string }> | null
  >(null);

  const [newName, setNewName] = useState('');
  const [newCountry, setNewCountry] = useState('India');
  const [newRole, setNewRole] = useState<PlayerRole>('BATTER');
  const [newRating, setNewRating] = useState(80);
  const [newBasePrice, setNewBasePrice] = useState(75);
  const [newSet, setNewSet] = useState<AuctionSetKey>('STAR_BATTERS');
  const [newAliases, setNewAliases] = useState('');
  const [csvText, setCsvText] = useState('');
  const [aliasInputs, setAliasInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) router.replace('/lobby');
  }, [loading, user, router]);

  const loadAll = useCallback(async () => {
    try {
      const [m, p, u, g, mt] = await Promise.all([
        apiFetch<AdminMetrics>('/admin/metrics'),
        apiFetch<CricketPlayerDto[]>(
          `/admin/players${search ? `?search=${encodeURIComponent(search)}` : ''}`,
        ),
        apiFetch<AdminUserRow[]>('/admin/users'),
        apiFetch<AdminGameRow[]>('/admin/games'),
        apiFetch<AdminMatchRow[]>('/admin/matches'),
      ]);
      setMetrics(m);
      setPlayers(p);
      setUsers(u);
      setGames(g);
      setMatches(mt);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    }
  }, [search, toast]);

  useEffect(() => {
    if (user?.role === 'ADMIN') void loadAll();
  }, [user, loadAll]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <AppShell>
        <div className="py-24 text-center font-mono text-xs uppercase text-cv-dim">
          CHECKING ADMIN ACCESS...
        </div>
      </AppShell>
    );
  }

  const handleCreatePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/players', {
        method: 'POST',
        body: JSON.stringify({
          canonicalName: newName,
          country: newCountry,
          isOverseas: newCountry.trim().toLowerCase() !== 'india',
          role: newRole,
          battingStyle: 'Right-hand bat',
          bowlingStyle: newRole === 'BOWLER' ? 'Right-arm fast' : 'None',
          rating: newRating,
          leadership: 65,
          basePriceLakhs: newBasePrice,
          auctionSet: newSet,
          aliases: newAliases.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      toast(`Added ${newName}.`, 'success');
      setNewName('');
      setNewAliases('');
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not add player.', 'error');
    }
  };

  const handleImportCsv = async () => {
    if (!csvText.trim()) return;
    try {
      const res = await apiFetch<{ imported: number; skipped: number }>('/admin/players/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      });
      toast(`CSV imported: ${res.imported} added, ${res.skipped} skipped.`, 'success');
      setCsvText('');
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'CSV import failed.', 'error');
    }
  };

  const togglePlayerActive = async (p: CricketPlayerDto) => {
    await apiFetch(`/admin/players/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !p.active }),
    });
    await loadAll();
  };

  const handleAddAlias = async (playerId: string) => {
    const alias = aliasInputs[playerId]?.trim();
    if (!alias) return;
    try {
      await apiFetch(`/admin/players/${playerId}/aliases`, {
        method: 'POST',
        body: JSON.stringify({ alias }),
      });
      setAliasInputs((prev) => ({ ...prev, [playerId]: '' }));
      toast('Alias added.', 'success');
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not add alias.', 'error');
    }
  };

  const toggleUserDisabled = async (u: AdminUserRow) => {
    try {
      await apiFetch(`/admin/users/${u.id}/disabled`, {
        method: 'PATCH',
        body: JSON.stringify({ disabled: !u.disabled }),
      });
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed.', 'error');
    }
  };

  const toggleGame = async (g: AdminGameRow) => {
    await apiFetch(`/admin/games/${g.id}/enabled`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !g.enabled }),
    });
    await loadAll();
  };

  const viewEvents = async (matchId: string) => {
    const events = await apiFetch<Array<{ sequence: number; eventType: string; createdAt: string }>>(
      `/admin/matches/${matchId}/events`,
    );
    setSelectedEvents(events);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="border-b border-cv-border pb-5">
          <p className="cv-label text-cv-gold">[ SYSTEM // ADMIN CONTROL ]</p>
          <h1 className="mt-2 font-display text-4xl uppercase text-cv-ink">
            CONTROL <span className="text-cv-gold">DESK.</span>
          </h1>
        </div>

        {metrics && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'USERS', value: metrics.users },
              { label: 'ROOMS CREATED', value: metrics.roomsCreated },
              { label: 'COMPLETED', value: metrics.matchesCompleted },
              { label: 'COMPLETION %', value: `${metrics.completionRate}%` },
              { label: 'PLAYERS / ALIASES', value: `${metrics.activeCricketPlayers}/${metrics.aliasesCount}` },
            ].map((m) => (
              <div key={m.label} className="border border-cv-border bg-cv-card p-4">
                <p className="cv-label">{m.label}</p>
                <p className="mt-1 font-display text-2xl text-cv-ink">{m.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'players', label: 'PLAYERS', icon: Database },
            { id: 'matches', label: 'MATCHES & LOGS', icon: Activity },
            { id: 'users', label: 'USERS', icon: Users },
            { id: 'games', label: 'GAMES', icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={cn(
                  'inline-flex items-center gap-1.5 border px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em]',
                  tab === t.id
                    ? 'border-cv-gold bg-cv-gold text-[#080A08]'
                    : 'border-cv-border bg-cv-surface text-cv-dim hover:text-cv-ink',
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'players' && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <form onSubmit={handleCreatePlayer} className="space-y-3 border border-cv-border bg-cv-card p-5">
                <p className="inline-flex items-center gap-1.5 cv-label text-cv-lime">
                  <Plus className="h-3.5 w-3.5" /> ADD CRICKET PLAYER
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Canonical Name" className="cv-input" />
                  <input required value={newCountry} onChange={(e) => setNewCountry(e.target.value)} placeholder="Country" className="cv-input" />
                  <select value={newRole} onChange={(e) => setNewRole(e.target.value as PlayerRole)} className="cv-input">
                    <option value="BATTER">Batter</option>
                    <option value="BOWLER">Bowler</option>
                    <option value="ALL_ROUNDER">All-Rounder</option>
                    <option value="WICKETKEEPER">Wicketkeeper</option>
                  </select>
                  <select value={newSet} onChange={(e) => setNewSet(e.target.value as AuctionSetKey)} className="cv-input">
                    <option value="ELITE_MARQUEE">Elite / Marquee</option>
                    <option value="STAR_BATTERS">Star Batters</option>
                    <option value="STAR_BOWLERS">Star Bowlers</option>
                    <option value="ALL_ROUNDERS">All-Rounders</option>
                    <option value="WICKETKEEPERS">Wicketkeepers</option>
                    <option value="OVERSEAS_PICKS">Overseas Picks</option>
                    <option value="UNCAPPED_PLAYERS">Uncapped Players</option>
                    <option value="LEGENDS">Legends</option>
                    <option value="NAME_CHAIN_POOL">Name Chain World Pool</option>
                  </select>
                  <input type="number" min={40} max={99} value={newRating} onChange={(e) => setNewRating(Number(e.target.value))} placeholder="Rating" className="cv-input" />
                  <input type="number" min={10} value={newBasePrice} onChange={(e) => setNewBasePrice(Number(e.target.value))} placeholder="Base Price (L)" className="cv-input" />
                </div>
                <input value={newAliases} onChange={(e) => setNewAliases(e.target.value)} placeholder="Aliases (comma-separated)" className="cv-input" />
                <button type="submit" className="cv-btn-primary">ADD PLAYER</button>
              </form>

              <div className="space-y-3 border border-cv-border bg-cv-card p-5">
                <p className="inline-flex items-center gap-1.5 cv-label text-cv-gold">
                  <Upload className="h-3.5 w-3.5" /> BULK CSV IMPORT
                </p>
                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="canonicalName,country,isOverseas,role,battingStyle,bowlingStyle,rating,leadership,basePriceLakhs,auctionSet,aliases"
                  className="cv-input font-mono text-xs"
                />
                <button type="button" onClick={handleImportCsv} className="cv-btn-gold">IMPORT CSV</button>
              </div>
            </div>

            <div className="space-y-4 border border-cv-border bg-cv-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="cv-label text-cv-ink">MASTER DATABASE ({players.length})</span>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search cricketer..." className="cv-input max-w-xs" />
              </div>
              <div className="max-h-[480px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-cv-surface font-mono text-[10px] uppercase text-cv-dim">
                    <tr>
                      <th className="p-2.5">Player</th>
                      <th className="p-2.5">Letters</th>
                      <th className="p-2.5">Role</th>
                      <th className="p-2.5">Rtg / Base</th>
                      <th className="p-2.5">Aliases</th>
                      <th className="p-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cv-border">
                    {players.map((p) => (
                      <tr key={p.id}>
                        <td className="p-2.5 font-heading font-bold uppercase text-cv-ink">
                          {p.canonicalName}
                          <div className="font-mono text-[9px] font-normal text-cv-dim">{p.country}</div>
                        </td>
                        <td className="p-2.5 font-mono text-cv-lime">{p.startingLetter} → {p.endingLetter}</td>
                        <td className="p-2.5 font-mono text-[10px] text-cv-dim">{p.role}</td>
                        <td className="p-2.5 font-mono text-cv-ink">{p.rating} / {formatINR(p.basePriceLakhs)}</td>
                        <td className="p-2.5">
                          <div className="flex flex-wrap gap-1">
                            {p.aliases.map((a) => (
                              <span key={a.id} className="border border-cv-border bg-cv-bg px-1.5 py-0.5 font-mono text-[9px] text-cv-dim">
                                {a.alias}
                              </span>
                            ))}
                          </div>
                          <div className="mt-1 flex gap-1">
                            <input
                              value={aliasInputs[p.id] || ''}
                              onChange={(e) => setAliasInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                              placeholder="+ alias"
                              className="w-24 border border-cv-border bg-cv-bg px-1.5 py-0.5 font-mono text-[10px] text-cv-ink"
                            />
                            <button type="button" onClick={() => handleAddAlias(p.id)} className="border border-cv-border bg-cv-elevated px-2 py-0.5 font-mono text-[9px] uppercase text-cv-ink hover:border-cv-lime">
                              ADD
                            </button>
                          </div>
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => togglePlayerActive(p)}
                            className={cn(
                              'border px-2 py-1 font-mono text-[9px] font-bold uppercase',
                              p.active ? 'border-cv-lime text-cv-lime' : 'border-[#FF5A5F] text-[#FF5A5F]',
                            )}
                          >
                            {p.active ? 'ACTIVE' : 'OFF'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'matches' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-cv-border bg-cv-card">
              <div className="border-b border-cv-border px-5 py-3 cv-label text-cv-ink">RECENT MATCHES</div>
              <div className="divide-y divide-cv-border">
                {matches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => viewEvents(m.id)}
                    className="flex w-full items-center justify-between px-5 py-3 text-left text-xs transition hover:bg-cv-elevated"
                  >
                    <div>
                      <p className="font-heading font-bold uppercase text-cv-ink">
                        {m.gameName} <span className="font-mono text-cv-muted">#{m.roomCode}</span>
                      </p>
                      <p className="font-mono text-[10px] text-cv-dim">
                        {m.playerCount}P · {m.eventsCount} EVENTS · WIN: {m.winner || '—'}
                      </p>
                    </div>
                    <span className="border border-cv-border px-2 py-0.5 font-mono text-[9px] text-cv-lime">
                      {m.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="border border-cv-border bg-cv-card p-5">
              <p className="cv-label mb-3 text-cv-ink">EVENT LOG INSPECTOR</p>
              {!selectedEvents ? (
                <p className="text-xs text-cv-muted">Select a match to inspect ordered events.</p>
              ) : (
                <div className="max-h-96 space-y-1.5 overflow-y-auto font-mono text-[11px]">
                  {selectedEvents.map((ev) => (
                    <div key={ev.sequence} className="border border-cv-border/60 bg-cv-bg px-3 py-1.5">
                      <span className="text-cv-muted">#{ev.sequence}</span>{' '}
                      <span className="text-cv-lime">{ev.eventType}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="border border-cv-border bg-cv-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cv-border bg-cv-surface font-mono text-[10px] uppercase text-cv-dim">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cv-border">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-heading font-bold uppercase text-cv-ink">{u.displayName}</p>
                      <p className="font-mono text-[10px] text-cv-dim">{u.email}</p>
                    </td>
                    <td className="px-5 py-3 font-mono text-[10px] font-bold text-cv-gold">{u.role}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleUserDisabled(u)}
                        className={cn(
                          'border px-3 py-1 font-mono text-[10px] font-bold uppercase',
                          u.disabled ? 'border-cv-lime text-cv-lime' : 'border-[#FF5A5F] text-[#FF5A5F]',
                        )}
                      >
                        {u.disabled ? 'ENABLE' : 'DISABLE'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'games' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {games.map((g) => (
              <div key={g.id} className="flex items-center justify-between border border-cv-border bg-cv-card p-5">
                <div>
                  <p className="font-heading font-bold uppercase text-cv-ink">{g.name}</p>
                  <p className="font-mono text-[10px] text-cv-dim">{g.key}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleGame(g)}
                  className={cn(
                    'border px-4 py-2 font-mono text-[10px] font-bold uppercase',
                    g.enabled
                      ? 'border-cv-lime bg-cv-lime text-[#080A08]'
                      : 'border-cv-border bg-cv-surface text-cv-dim',
                  )}
                >
                  {g.enabled ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
