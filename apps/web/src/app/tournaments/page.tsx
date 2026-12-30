'use client';

import Link from 'next/link';
import { Calendar, Trophy, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

export default function TournamentsPage() {
  const formats = [
    {
      tag: 'PLANNED // FORMAT A',
      title: 'NAME CHAIN KNOCKOUT CUP',
      desc: 'Single-elimination rounds using Lives mode (30s turn timers). Last survivor advances to the championship table.',
      accent: 'border-cv-lime/40 text-cv-lime',
    },
    {
      tag: 'PLANNED // FORMAT B',
      title: '10-FRANCHISE MEGA AUCTION',
      desc: 'Full Classic ₹130 Cr auction across 18–25 squad slots, accelerated round, and automated 100-point Playing XI scoring.',
      accent: 'border-cv-gold/40 text-cv-gold',
    },
    {
      tag: 'PLANNED // FORMAT C',
      title: 'WEEKEND COMMUNITY LADDER',
      desc: 'Rolling weekly points standings across Cricket Name Chain and IPL Auction Arena with seasonal badges.',
      accent: 'border-cv-blue/40 text-cv-blue',
    },
  ];

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border border-cv-gold/50 bg-cv-card p-8 sm:p-12">
          <span className="inline-flex items-center gap-2 border border-cv-gold bg-cv-gold/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cv-gold">
            <Trophy className="h-3.5 w-3.5" /> SEASON 01 · COMING SOON
          </span>
          <h1 className="mt-4 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-6xl">
            TOURNAMENTS &amp; <span className="text-cv-gold">CUPS.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cv-dim sm:text-base">
            Official bracketed tournaments are on the CricVerse roadmap (FRD §4.2). No fake
            brackets or synthetic results are displayed here. While Season 01 prepares for launch,
            run your own private group matches in the live lobby.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/rooms/create" className="cv-btn-gold">
              HOST PRIVATE MATCH <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/leaderboard" className="cv-btn-secondary">
              VIEW LIVE LEADERBOARD
            </Link>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {formats.map((f) => (
            <div key={f.title} className="border border-cv-border bg-cv-surface p-6">
              <span className={`inline-block border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] ${f.accent}`}>
                {f.tag}
              </span>
              <h2 className="mt-4 font-heading text-lg font-bold uppercase text-cv-ink">
                {f.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-cv-dim">{f.desc}</p>
              <div className="mt-5 flex items-center gap-2 border-t border-cv-border pt-3 font-mono text-[10px] text-cv-muted">
                <Calendar className="h-3.5 w-3.5" />
                <span>REGISTRATION: TBD</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
