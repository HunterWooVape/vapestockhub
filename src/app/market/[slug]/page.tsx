import { getPublicInventory } from '@/lib/public-inventory'
import InventoryCollection from '@/components/inventory/InventoryCollection'
import { Metadata } from 'next'
import { siteConfig } from '@/lib/site'
import {
  inventoryTargetsFeaturedMarket,
  resolveFeaturedMarketLabelBySlug,
} from '@/lib/inventory-markets'
import { notFound } from 'next/navigation'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params
  const marketOptions = await getPublicInventory()

  const marketName = resolveFeaturedMarketLabelBySlug(marketOptions ?? [], resolvedParams.slug)

  if (!marketName) {
    return {
      title: 'Market Not Found | VapeStockHub',
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  return {
    title: `Wholesale Disposable Vapes for ${marketName} Buyers | VapeStockHub`,
    description: `Browse wholesale disposable vapes for ${marketName} buyers. Check available units, MOQ, and warehouse locations.`,
    alternates: {
      canonical: `${siteConfig.url}/market/${resolvedParams.slug}`,
    },
    robots: {
      index: false,
      follow: true,
    },
  }
}

export default async function MarketPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const marketOptions = await getPublicInventory()

  const marketName = resolveFeaturedMarketLabelBySlug(marketOptions ?? [], resolvedParams.slug)

  if (!marketName) {
    notFound()
  }

  const items = marketOptions.filter((item) => inventoryTargetsFeaturedMarket(item, marketName))

  const marketFaqs = [
    {
      question: `Can I source wholesale disposable vapes for ${marketName} here?`,
      answer: `Browse available and sold-out listings for ${marketName} buyers, or ask about restock and wholesale alternatives.`,
    },
    {
      question: 'Does this page only show local warehouse supply?',
      answer: 'No. Listings include regional and overseas warehouses. Always confirm warehouse availability on inquiry.',
    },
    {
      question: `Do you guarantee import clearance for ${marketName}?`,
      answer: 'No. Buyers and suppliers must independently confirm local rules, import requirements, and commercial terms.',
    },
  ]

  if (items.length === 0) {
    notFound()
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-border bg-surface/40 p-6 text-left sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl text-foreground mb-4">
          Wholesale Disposable Vapes for <span className="text-teal-DEFAULT">{marketName}</span>
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted">
          Wholesale listings across local and overseas warehouses. Confirm live availability and destination requirements on inquiry.
        </p>
      </div>

      <InventoryCollection items={items} sourcePageType="market" sourcePageSlug={resolvedParams.slug} sourcingContext={`wholesale disposable vapes for ${marketName}`} />

      <section className="border-t border-border pt-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold">{marketName} Market FAQ</h2>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {marketFaqs.map((faq) => (
            <div key={faq.question} className="rounded-xl border border-border bg-surface p-6">
              <h3 className="text-lg font-bold mb-2">{faq.question}</h3>
              <p className="text-sm text-muted">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
