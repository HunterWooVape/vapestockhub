import TrustCenterLinks from '@/components/site/TrustCenterLinks'
import { siteConfig } from '@/lib/site'

export const metadata = {
  title: 'Shipping & Returns | VapeStockHub',
  description:
    'B2B shipping and return terms for wholesale disposable vape inquiries, including quote-based freight and warehouse dispatch confirmation.',
  alternates: {
    canonical: '/shipping-returns',
  },
}

function buildShippingReturnsJsonLd() {
  const pageUrl = `${siteConfig.url}/shipping-returns`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Shipping & Returns',
        description: 'B2B shipping and return policy context for VapeStockHub wholesale inquiries.',
      },
      {
        '@type': 'Organization',
        '@id': `${siteConfig.url}#organization`,
        name: siteConfig.name,
        url: siteConfig.url,
        email: siteConfig.contactEmail,
        hasMerchantReturnPolicy: {
          '@id': `${pageUrl}#return-policy`,
        },
        hasShippingService: {
          '@id': `${pageUrl}#shipping-policy`,
        },
      },
      {
        '@type': 'MerchantReturnPolicy',
        '@id': `${pageUrl}#return-policy`,
        name: 'B2B negotiated return terms',
        returnPolicyCategory: 'https://schema.org/MerchantReturnUnspecified',
        merchantReturnLink: pageUrl,
        description:
          'VapeStockHub does not operate retail checkout or consumer returns. Return, replacement, inspection, and after-sales terms are confirmed directly between B2B commercial parties before procurement.',
      },
      {
        '@type': 'ShippingService',
        '@id': `${pageUrl}#shipping-policy`,
        name: 'B2B quote-based shipping coordination',
        provider: {
          '@id': `${siteConfig.url}#organization`,
        },
        description:
          'Shipment route, freight method, warehouse handoff, lead time, documents, customs responsibility, and shipping cost are confirmed during direct B2B inquiry for each wholesale order.',
        shippingConditions: {
          '@type': 'ShippingConditions',
          name: 'Destination and freight terms confirmed on inquiry',
          shippingDestination: {
            '@type': 'DefinedRegion',
            name: 'Buyer destination confirmed during B2B inquiry',
          },
        },
      },
    ],
  }
}

export default function ShippingReturnsPage() {
  const jsonLd = buildShippingReturnsJsonLd()

  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="text-3xl font-bold md:text-5xl">Shipping &amp; Returns</h1>
        <p className="text-muted">
          VapeStockHub is a B2B wholesale discovery and inquiry-routing platform. Shipping, delivery, inspection, replacement, and return terms are confirmed directly during B2B commercial discussion.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">1. Quote-Based Shipping</h2>
        <p className="text-muted">
          Product pages show warehouse location, MOQ, and available quantity, but VapeStockHub does not provide fixed retail checkout shipping rates. Freight route, handoff point, shipping cost, documents, and lead time are confirmed on direct inquiry.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">2. Warehouse and Destination Checks</h2>
        <p className="text-muted">
          Buyers should confirm the current warehouse, remaining quantity, destination country, packaging requirements, customs documents, and any import restrictions before committing to an order.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">3. Return and After-Sales Terms</h2>
        <p className="text-muted">
          VapeStockHub does not operate consumer returns, platform-managed refunds, or checkout-based after-sales service. Any return, replacement, inspection, sample approval, or defect claim process must be agreed directly between the commercial parties before purchase.
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-8">
        <h2 className="text-xl font-bold">4. Platform Role</h2>
        <p className="text-muted">
          The platform organizes wholesale product listings and routes qualified inquiries. It does not act as a shipping carrier, customs broker, payment intermediary, or guarantor of delivery, customs clearance, product legality, or after-sales outcomes.
        </p>
      </section>

      <TrustCenterLinks currentPage="shipping-returns" />
    </main>
  )
}
