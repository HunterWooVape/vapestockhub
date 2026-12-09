import Link from 'next/link'
import { PRICE_BASE_PATH, siteConfig } from '@/lib/site'

export const metadata = {
  alternates: { canonical: `${siteConfig.url}${PRICE_BASE_PATH}` },
  title: 'Wholesale Disposable Vape Prices by Range | VapeStockHub',
  description: 'Browse wholesale disposable vape prices by range, from cheap disposable vapes under $3 to mid-tier and premium bulk lines.',
}

export default function PriceIndexPage() {
  const priceTiers = [
    { name: 'Under $3.00', slug: 'under-3', desc: 'Cheap disposable vapes and wholesale clearance under $3 per unit.', isHot: true },
    { name: '$3.00 – $5.00', slug: '3-to-5', desc: 'Mid-tier wholesale disposable vapes for steady retail turnover.', isHot: false },
    { name: '$5.00 – $8.00', slug: '5-to-8', desc: 'High-puff wholesale disposable vapes priced from $5 to $8.', isHot: false },
    { name: 'Over $8.00', slug: 'over-8', desc: 'Specialty kits, pods, and premium hardware over $8.', isHot: false },
  ]

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-border bg-surface p-8 text-center sm:p-12">
        <h1 className="text-3xl font-bold text-foreground md:text-5xl">
          Disposable Vape <span className="text-teal-DEFAULT">Wholesale Prices</span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-muted sm:text-lg">
          Compare bulk disposable vapes by unit price range, MOQ, and warehouse.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {priceTiers.map((tier) => (
          <Link
            key={tier.slug}
            href={`${PRICE_BASE_PATH}/${tier.slug}`}
            className={`group rounded-xl border p-8 transition-all hover:border-teal-DEFAULT ${
              tier.isHot ? 'border-teal-DEFAULT/50 bg-teal-DEFAULT/5' : 'border-border bg-surface'
            }`}
          >
            <h2 className="mb-2 text-2xl font-bold transition-colors group-hover:text-teal-DEFAULT">
              {tier.name}
            </h2>
            <p className="text-muted">{tier.desc}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}
