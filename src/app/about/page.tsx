import Link from 'next/link'

import TrustCenterLinks from '@/components/site/TrustCenterLinks'
import { CLEARANCE_PATH, WHOLESALE_BASE_PATH } from '@/lib/site'

export const metadata = {
  title: 'About VapeStockHub | B2B Wholesale Disposable Vapes & Clearance',
  description:
    'Learn how VapeStockHub helps B2B buyers find wholesale disposable vapes, compare warehouse availability, and inquire directly via Telegram or WhatsApp.',
}

const operatingPrinciples = [
  'Wholesale-first: organized around live unit counts, MOQ, and warehouse location.',
  'B2B-only: built for distributors, wholesalers, and vape retailers with no consumer checkout.',
  'Direct inquiry: Telegram, WhatsApp, and email route inquiries straight to commercial confirmation.',
  'Source-side access: Shenzhen and regional warehouse visibility across USA, EU, and UAE hubs.',
]

export default function AboutPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="text-3xl font-bold md:text-5xl">
          About <span className="text-teal-DEFAULT">VapeStockHub</span>
        </h1>
        <p className="mt-4 max-w-3xl text-lg text-muted">
          VapeStockHub is a B2B wholesale disposable vape and clearance discovery platform connecting trade buyers with active warehouse supply and direct Telegram or WhatsApp inquiry.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">What the Platform Does</h2>
          <p className="text-muted">
            We organize wholesale disposable vapes and clearance deals by brand, warehouse, and price range so trade buyers can review specifications, MOQ, and flavor breakdowns in one place.
          </p>
          <p className="text-muted">
            Qualified inquiries route directly to Telegram, WhatsApp, or email where live quantities, tiered pricing, and dispatch terms are confirmed.
          </p>
        </div>
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">What the Platform Does Not Do</h2>
          <p className="text-muted">
            VapeStockHub is not a retail checkout site, payment processor, or consumer nicotine store. It does not replace independent buyer or supplier due diligence.
          </p>
          <p className="text-muted">
            Public listing visibility does not equal regulatory approval, legal clearance, or transaction guarantee in any jurisdiction.
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-2xl font-bold">Operating Principles</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {operatingPrinciples.map((principle) => (
            <div key={principle} className="rounded-xl border border-border bg-background p-5">
              <p className="text-sm text-muted">{principle}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-8 sm:p-10">
        <h2 className="text-2xl font-bold">Browse Live Wholesale Supply</h2>
        <p className="mt-3 max-w-3xl text-muted">
          Compare bulk disposable vapes across global warehouses, screen under-$3 clearance offers, or contact our B2B desk directly.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={WHOLESALE_BASE_PATH}
            className="inline-flex items-center justify-center rounded-xl bg-teal-DEFAULT px-5 py-3 font-bold text-background transition-colors hover:bg-teal-hover"
          >
            Browse Wholesale
          </Link>
          <Link
            href={CLEARANCE_PATH}
            className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-5 py-3 font-medium text-foreground transition-colors hover:bg-surface"
          >
            Clearance Vapes
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-5 py-3 font-medium text-foreground transition-colors hover:bg-surface"
          >
            Contact
          </Link>
        </div>
      </section>

      <TrustCenterLinks currentPage="about" />
    </main>
  )
}
