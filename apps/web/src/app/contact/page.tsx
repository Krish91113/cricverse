import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

export default function ContactPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8 py-6">
        <div className="border-b border-cv-border pb-6">
          <p className="cv-label text-cv-lime">[ CONTACT // SUPPORT ]</p>
          <h1 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
            GET IN <span className="text-cv-lime">TOUCH.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-cv-dim sm:text-base">
            Found a missing cricketer name, spotted a spelling edge case, or want to suggest a new
            game format? Reach out via the community repository issue tracker.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border border-cv-border bg-cv-card p-6 space-y-3">
            <p className="cv-label text-cv-lime">CONNECT WITH THE DEVELOPER</p>
            <p className="text-xs leading-relaxed text-cv-dim">
              Developed by Krish. Reach out on LinkedIn for collaborations, feedback, or questions
              about CricVerse.
            </p>
            <div className="pt-2">
              <a
                href="https://www.linkedin.com/in/krish9113/"
                target="_blank"
                rel="noreferrer"
                className="cv-btn-primary"
              >
                LINKEDIN PROFILE
              </a>
            </div>
          </div>

          <div className="border border-cv-border bg-cv-card p-6 space-y-3">
            <p className="cv-label text-cv-ink">BUG REPORTS &amp; FEATURE IDEAS</p>
            <p className="text-xs leading-relaxed text-cv-dim">
              Submit bugs, missing player aliases, or gameplay feedback directly through GitHub
              Issues on the CricVerse repository.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href="https://github.com/Krish91113/cricverse/issues"
                target="_blank"
                rel="noreferrer"
                className="cv-btn-secondary"
              >
                OPEN AN ISSUE
              </a>
              <Link href="/games" className="cv-btn-secondary">
                BACK TO GAMES
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
