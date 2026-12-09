import TrustCenterLinks from '@/components/site/TrustCenterLinks'

export const metadata = {
  title: 'Compliance | VapeStockHub',
  description:
    'VapeStockHub compliance principles for lawful B2B trade, age-restricted products, jurisdiction checks, and commercial due diligence.',
}

export default function CompliancePage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="text-3xl font-bold md:text-5xl">Compliance</h1>
        <p className="text-muted">
          VapeStockHub is intended for lawful B2B trade discovery and commercial inquiries only. Buyers and suppliers must complete their own legal, tax, customs, and regulatory review before doing business.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">1. B2B and Age-Restricted Audience Only</h2>
        <p className="text-muted">
          This platform is not intended for minors or direct-to-consumer nicotine retail. All users must operate in a lawful commercial context and observe applicable age-restricted product laws.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">2. Jurisdiction and Import Responsibility</h2>
        <p className="text-muted">
          Product legality, nicotine limits, flavor rules, packaging standards, taxes, and import controls vary by jurisdiction. A listing on VapeStockHub does not certify regulatory clearance or import authorization in your destination.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">3. Due-Diligence Checklist</h2>
        <div className="space-y-3 text-muted">
          <p>Confirm product type, nicotine format, and packaging legality for your destination.</p>
          <p>Confirm MOQ, remaining quantity, warehouse location, and freight terms directly before payment.</p>
          <p>Verify any required labeling, tax stamps, customs declarations, or local registrations.</p>
        </div>
      </section>

      <TrustCenterLinks currentPage="compliance" />
    </main>
  )
}
