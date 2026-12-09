import Link from 'next/link'

const trustPageItems = [
  {
    key: 'about',
    href: '/about',
    label: 'About',
    description: 'How our B2B wholesale discovery and inquiry model operates.',
  },
  {
    key: 'contact',
    href: '/contact',
    label: 'Contact',
    description: 'Telegram, WhatsApp, and email for wholesale inquiries.',
  },
  {
    key: 'privacy',
    href: '/privacy',
    label: 'Privacy Policy',
    description: 'How browsing, inquiry routing, and operational logs are handled.',
  },
  {
    key: 'terms',
    href: '/terms',
    label: 'Terms of Service',
    description: 'Platform scope, B2B-only rules, and responsibility limits.',
  },
  {
    key: 'shipping-returns',
    href: '/shipping-returns',
    label: 'Shipping & Returns',
    description: 'Quote-based B2B freight and direct return-term confirmation.',
  },
  {
    key: 'compliance',
    href: '/compliance',
    label: 'Compliance',
    description: 'Lawful-trade principles and destination due diligence.',
  },
] as const

type TrustCenterLinksProps = {
  currentPage: (typeof trustPageItems)[number]['key']
}

export default function TrustCenterLinks({ currentPage }: TrustCenterLinksProps) {
  const relatedItems = trustPageItems.filter((item) => item.key !== currentPage)

  return (
    <section className="border-t border-border pt-8">
      <h2 className="mb-6 text-2xl font-bold">Trust &amp; Legal</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {relatedItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-teal-DEFAULT/50"
          >
            <h3 className="text-lg font-bold">{item.label}</h3>
            <p className="mt-2 text-sm text-muted">{item.description}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}
