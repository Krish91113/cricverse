import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 py-6">
        <div className="border-b border-cv-border pb-6">
          <p className="cv-label text-cv-lime">[ LEGAL // PRIVACY ]</p>
          <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink">
            PRIVACY <span className="text-cv-lime">POLICY.</span>
          </h1>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-cv-dim">
          <section className="border border-cv-border bg-cv-card p-6">
            <h2 className="font-heading text-sm font-bold uppercase text-cv-ink">
              What We Store
            </h2>
            <p className="mt-2 text-xs leading-relaxed">
              When you register, CricVerse stores your display name, email address, hashed password
              (never plaintext), chosen avatar monogram, rooms played, and match scores to power
              your profile and the global leaderboard.
            </p>
          </section>
          <section className="border border-cv-border bg-cv-card p-6">
            <h2 className="font-heading text-sm font-bold uppercase text-cv-ink">
              How Data Is Used
            </h2>
            <p className="mt-2 text-xs leading-relaxed">
              Your data is used solely to run CricVerse authentication, live rooms, game history,
              and standings. We do not sell personal information to third parties.
            </p>
          </section>
          <section className="border border-cv-border bg-cv-card p-6">
            <h2 className="font-heading text-sm font-bold uppercase text-cv-ink">
              Session Storage
            </h2>
            <p className="mt-2 text-xs leading-relaxed">
              An authentication token is stored locally in your browser so you remain signed in and
              can reconnect smoothly to live WebSocket game rooms.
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
