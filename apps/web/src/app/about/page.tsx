import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

export default function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8 py-6">
        <div className="border-b border-cv-border pb-6">
          <p className="cv-label text-cv-lime">[ ABOUT // CRICVERSE ]</p>
          <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
            MADE FOR <span className="text-cv-lime">CRICKET FANS.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-cv-dim sm:text-base">
            CricVerse is a multiplayer cricket gaming network where friends turn cricket knowledge
            and squad strategy into live competitive matches. Every timer, bid, and validation runs
            server-side so games stay fair, fast, and genuinely social.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border border-cv-border bg-cv-card p-6">
            <p className="cv-label text-cv-lime">FAIR PLAY</p>
            <p className="mt-2 text-xs leading-relaxed text-cv-dim">
              All Name Chain turns, typo checks, alias blocks, and IPL Auction bids are validated
              exclusively by the CricVerse backend in real time.
            </p>
          </div>
          <div className="border border-cv-border bg-cv-card p-6">
            <p className="cv-label text-cv-gold">ZERO WAGERING</p>
            <p className="mt-2 text-xs leading-relaxed text-cv-dim">
              Every rupee in Auction Arena is 100% virtual. CricVerse involves no real-money
              deposits, betting, or paid competitive advantages.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Link href="/games" className="cv-btn-primary">
            EXPLORE GAMES <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
