import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

export default function TermsPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 py-6">
        <div className="border-b border-cv-border pb-6">
          <p className="cv-label text-cv-lime">[ LEGAL // TERMS ]</p>
          <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink">
            TERMS OF <span className="text-cv-lime">SERVICE.</span>
          </h1>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-cv-dim">
          <section className="border border-cv-border bg-cv-card p-6">
            <h2 className="font-heading text-sm font-bold uppercase text-cv-ink">
              Entertainment &amp; Virtual Currency Only
            </h2>
            <p className="mt-2 text-xs leading-relaxed">
              CricVerse is a free social cricket gaming platform for entertainment only. All purses,
              bids, points, and rankings are purely virtual with zero monetary value.
            </p>
          </section>
          <section className="border border-cv-border bg-cv-card p-6">
            <h2 className="font-heading text-sm font-bold uppercase text-cv-ink">
              Fair Play &amp; Conduct
            </h2>
            <p className="mt-2 text-xs leading-relaxed">
              Attempting to exploit real-time sockets, automate submissions, impersonate other
              players, or disrupt lobbies may result in account suspension by administrators.
            </p>
          </section>
          <section className="border border-cv-border bg-cv-card p-6">
            <h2 className="font-heading text-sm font-bold uppercase text-cv-ink">
              Player Name Data
            </h2>
            <p className="mt-2 text-xs leading-relaxed">
              Public cricket player names are sourced from curated entries and the open Cricsheet
              register. Team emblems are custom fan-tribute vector art created for CricVerse.
            </p>
          </section>
        </div>

        <Link href="/" className="cv-btn-secondary">
          ← BACK HOME
        </Link>
      </div>
    </AppShell>
  );
}
