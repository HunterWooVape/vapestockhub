import TrustCenterLinks from '@/components/site/TrustCenterLinks'

export const metadata = {
  title: 'Privacy Policy | VapeStockHub',
  description:
    'How VapeStockHub handles browsing data, inquiry routing data, and operational logs for its B2B wholesale disposable vape platform.',
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="text-3xl font-bold md:text-5xl">Privacy Policy</h1>
        <p className="text-muted">
          This Privacy Policy explains how VapeStockHub handles browsing data, inquiry routing data, and operational information when business users access wholesale pages or contact channels.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">1. Scope of This Policy</h2>
        <p className="text-muted">
          VapeStockHub is a B2B wholesale discovery and lead-routing platform. This policy applies to information collected through the website, including page browsing, contact-button routing, and operational website activity.
        </p>
        <p className="text-muted">
          This policy does not replace the privacy practices of third-party messaging platforms such as Telegram or WhatsApp.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">2. Information We May Collect</h2>
        <div className="space-y-3 text-muted">
          <p>Contact-channel routing metadata such as source page type, source page slug, and product slug attached to Telegram or WhatsApp redirects.</p>
          <p>General technical and analytics data, including referrer data, browser information, device type, and page usage needed to operate the platform.</p>
          <p>Information you voluntarily provide by email or inquiry messages, such as company name, requested products, warehouse preference, and target quantity.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">3. How We Use Information</h2>
        <div className="space-y-3 text-muted">
          <p>We use collected data to route inquiries, understand which wholesale pages generate buyer interest, maintain website functionality, and prevent abuse.</p>
          <p>We do not sell inquiry data as a standalone data product to unrelated third parties.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">4. Cookies, Retention, and Contact</h2>
        <p className="text-muted">
          VapeStockHub uses limited cookies or session storage for secure internal access, basic analytics, and routing continuity. We retain operational data only as long as reasonably needed. For privacy questions, reach out via the Contact page.
        </p>
      </section>

      <TrustCenterLinks currentPage="privacy" />
    </main>
  )
}
