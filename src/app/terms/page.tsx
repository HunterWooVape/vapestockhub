import TrustCenterLinks from '@/components/site/TrustCenterLinks'

export const metadata = {
  title: 'Terms of Service | VapeStockHub',
  description:
    'Terms of Service governing B2B access to VapeStockHub wholesale listings, pricing information, and direct inquiry channels.',
}

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="text-3xl font-bold md:text-5xl">Terms of Service</h1>
        <p className="text-muted">
          These Terms of Service govern access to VapeStockHub as a B2B wholesale discovery and inquiry-routing platform.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">1. Platform Role</h2>
        <p className="text-muted">
          VapeStockHub provides wholesale listing organization and inquiry routing for B2B trade discussions. The platform is not a retail store, shopping cart, payment intermediary, customs broker, or legal advisor.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">2. Eligibility and Acceptable Use</h2>
        <p className="text-muted">
          The website is intended for wholesalers, distributors, retailers, and importers engaged in lawful commercial evaluation. You agree not to use the site for consumer retail fulfillment, scraping abuse, or unlawful activity.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">3. Listing Information and No Transaction Guarantee</h2>
        <p className="text-muted">
          Availability, MOQ, unit pricing, and warehouse details may change without notice as wholesale supply moves. Buyers and suppliers must confirm all commercial terms directly before payment or shipment. VapeStockHub does not guarantee transaction, freight, customs, or regulatory outcomes.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">4. Third-Party Channels and Updates</h2>
        <p className="text-muted">
          Inquiries routed to Telegram, WhatsApp, or email are also subject to those platforms&apos; own terms. Continued use of VapeStockHub constitutes acceptance of any updates to these Terms.
        </p>
      </section>

      <TrustCenterLinks currentPage="terms" />
    </main>
  )
}
