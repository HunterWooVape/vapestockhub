import ContactButtons from '@/components/contact/ContactButtons'
import TrustCenterLinks from '@/components/site/TrustCenterLinks'
import { siteConfig } from '@/lib/site'

export const metadata = {
  title: 'Contact VapeStockHub | Wholesale Vape Supplier Desk',
  description:
    'Contact VapeStockHub for wholesale disposable vape inquiries via Telegram, WhatsApp, or email with brand, model, warehouse, and target quantity.',
}

export default function ContactPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="mb-4 text-3xl font-bold md:text-5xl">
          Contact <span className="text-teal-DEFAULT">VapeStockHub</span>
        </h1>
        <p className="max-w-3xl text-lg text-muted">
          Reach our B2B desk on Telegram, WhatsApp, or email for wholesale disposable vape quotes, live sheet requests, and warehouse availability checks.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">Direct Channels</h2>
          <ContactButtons sourcePageType="contact" sourcePageSlug="contact-page" primaryLabel="Message on Telegram" />
          <p className="text-sm text-muted">
            Include the product URL, brand, model, preferred warehouse, and target quantity for faster confirmation.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">Contact Details</h2>
          <div>
            <div className="mb-1 text-sm text-muted">Telegram</div>
            <div className="font-semibold">@{siteConfig.telegramUsername}</div>
          </div>
          <div>
            <div className="mb-1 text-sm text-muted">WhatsApp</div>
            <div className="font-semibold">+{siteConfig.whatsappNumber}</div>
          </div>
          <div>
            <div className="mb-1 text-sm text-muted">Email</div>
            <div className="font-semibold">{siteConfig.contactEmail}</div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">What to Include</h2>
          <div className="space-y-3 text-muted">
            <p>1. Product URL or brand and model name.</p>
            <p>2. Target quantity and MOQ flexibility.</p>
            <p>3. Preferred warehouse (USA, EU, UAE, or Shenzhen) and destination.</p>
            <p>4. Preferred flavor split or clearance price ceiling.</p>
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">B2B-Only Notice</h2>
          <p className="text-muted">
            VapeStockHub serves wholesale buyers, distributors, and retail businesses for lawful B2B trade inquiries only.
          </p>
          <p className="text-muted">
            Consumer retail or single-unit orders are not supported.
          </p>
        </div>
      </section>

      <TrustCenterLinks currentPage="contact" />
    </main>
  )
}
