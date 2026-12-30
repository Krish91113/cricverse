'use client';

import Link from 'next/link';
import { AUCTION_FRANCHISES } from '@cricverse/game-rules';
import { ShieldCheck, Sparkles, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { FranchiseLogo } from '@/components/FranchiseLogo';

export default function CommunityPage() {
  return (
    <AppShell>
      <div className="space-y-10">
        <div className="border-b border-cv-border pb-6">
          <p className="cv-label text-cv-lime">[ CULTURE // COMMUNITY ]</p>
          <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
            BUILT FOR <span className="text-cv-lime">CRICKET CREWS.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-cv-dim">
            CricVerse brings college groups, office leagues, and cricket obsessives together in
            fair, server-authoritative private arenas.
          </p>
        </div>

        {/* Fair play manifesto */}
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'FAIR PLAY FIRST',
              desc: 'No client-side timer tampering, no duplicate alias loopholes, no self-outbidding. Every ruling lives on the server.',
            },
            {
              icon: Sparkles,
              title: 'ZERO PAY-TO-WIN',
              desc: 'Virtual purses only. No real-money wagering, entry fees, or paid power-ups. Skill and cricket memory decide winners.',
            },
            {
              icon: Users,
              title: 'ALL 10 IPL TEAMS',
              desc: 'Pick from all 10 franchises with full names, official short codes, team colors, and custom-drawn crest emblems.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="border border-cv-border bg-cv-card p-6">
                <Icon className="h-5 w-5 text-cv-lime" />
                <h2 className="mt-4 font-heading text-base font-bold uppercase text-cv-ink">
                  {item.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-cv-dim">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* 10 Franchises Showcase */}
        <div>
          <p className="cv-label mb-3 text-cv-gold">[ AUCTION ARENA // ALL 10 IPL FRANCHISES ]</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {AUCTION_FRANCHISES.map((fr) => (
              <div key={fr.key} className="border border-cv-border bg-cv-surface p-4">
                <div className="flex items-center gap-3">
                  <FranchiseLogo
                    franchiseKey={fr.key}
                    shortCode={fr.shortCode}
                    primaryColor={fr.primaryColor}
                    secondaryColor={fr.secondaryColor}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="font-heading text-xs font-bold uppercase leading-tight text-cv-ink">
                      {fr.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-cv-muted">
                      {fr.shortCode} · {fr.city}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border border-cv-border bg-cv-card p-6">
          <div className="flex-1">
            <h3 className="font-heading text-lg font-bold uppercase text-cv-ink">
              Ready to host your squad&apos;s next showdown?
            </h3>
            <p className="text-xs text-cv-dim">
              Public chat and clubs are planned for later releases — private rooms are live now.
            </p>
          </div>
          <Link href="/rooms/create" className="cv-btn-primary">
            CREATE ROOM
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
