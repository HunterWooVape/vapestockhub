import { isAvailableStock } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import Link from 'next/link'
import type { Metadata } from 'next'
import InventoryCard from '@/components/inventory/InventoryCard'
import { getTrackedContactHref } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Wholesale Disposable Vapes & Clearance Stock | VapeStockHub',
  description: 'Source wholesale disposable vapes, clearance stock, and bulk vape offers by brand, price range, market, and warehouse. Request live price and availability via Telegram or WhatsApp.',
}

export default async function Home() {
  const inventory = await getPublicInventory()
  const activeItems = inventory.filter(isAvailableStock)
  const featuredItems = activeItems.filter((item) => item.is_featured)
    .sort((left, right) => (right.last_verified_at ?? '').localeCompare(left.last_verified_at ?? ''))
    .slice(0, 5)
  const featuredIds = new Set(featuredItems.map((item) => item.id))
  const latestItems = activeItems.filter((item) => !featuredIds.has(item.id))
    .sort((left, right) => right.created_at.localeCompare(left.created_at)).slice(0, 6)
  const pastItems = inventory.filter((item) => item.status === 'sold')
    .sort((left, right) => right.created_at.localeCompare(left.created_at)).slice(0, 6)

  return (
    <main className="flex-1 flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full py-20 px-4 flex flex-col items-center justify-center text-center bg-surface border-b border-border">
        <div className="max-w-3xl space-y-6">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground">
            Wholesale Disposable Vapes & <span className="text-teal-DEFAULT">Clearance Stock</span>
          </h1>
          <p className="text-xl text-muted">
            Browse active disposable vape stock, clearance-ready offers, and bulk wholesale listings by brand, price range, market, and warehouse.
          </p>
          <p className="text-sm text-muted max-w-2xl mx-auto">
            Send a direct inquiry to confirm live price, MOQ, and availability through WhatsApp or Telegram.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <Link href="/inventory" className="px-6 py-3 rounded-lg bg-teal-DEFAULT text-background font-semibold hover:bg-teal-hover transition-colors">
              Browse Wholesale Stock
            </Link>
            <a href={getTrackedContactHref({ channel: 'telegram', sourcePageType: 'home', sourcePageSlug: 'hero' })} className="px-6 py-3 rounded-lg border border-border text-foreground font-semibold hover:bg-background transition-colors">
              Request Bulk Quote
            </a>
          </div>
        </div>
      </section>

      {/* Featured inventory uses the existing manual selection and public data. */}
      {(featuredItems.length > 0 || activeItems.length === 0) && (
        <section aria-labelledby="featured-inventory-heading" className="mx-auto w-full max-w-[1160px] px-4 pt-10 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-teal-DEFAULT/25 bg-surface/35 p-3 sm:p-6">
            <div aria-hidden="true" className="absolute inset-x-6 top-0 h-px bg-teal-DEFAULT/60" />
            <div className="flex flex-wrap items-end justify-between gap-4 px-2 pb-6 pt-3 sm:px-0 sm:pt-1">
              <div><h2 id="featured-inventory-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">Featured inventory</h2><p className="mt-2 text-sm text-muted">Selected wholesale lots.</p></div>
              <div className="flex items-center gap-4"><span className="rounded-md border border-teal-DEFAULT/20 bg-teal-DEFAULT/5 px-2.5 py-1.5 text-xs tabular-nums text-teal-DEFAULT">{featuredItems.length} listings</span><Link href="/inventory" className="text-sm text-muted hover:text-teal-DEFAULT">View All →</Link></div>
            </div>
            {featuredItems.length > 0 ? (
              <div data-home-featured className="flex flex-col gap-3 sm:gap-4">{featuredItems.map((item) => <InventoryCard key={item.id} item={item} layout="row" />)}</div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-background/30 px-5 py-8 sm:p-10">
                <h3 className="text-xl font-semibold">Request wholesale stock</h3>
                <p className="mt-3 text-sm text-muted">Send your model, quantity and warehouse requirements.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={getTrackedContactHref({channel:'telegram',sourcePageType:'home',sourcePageSlug:'stock-request',message:"Hi VapeStockHub, I'm sourcing wholesale vape stock. Please help me find available lots."})} className="rounded-lg bg-teal-DEFAULT px-5 py-3 text-sm font-semibold text-background hover:bg-teal-hover">Request via Telegram</a>
                  <a href={getTrackedContactHref({channel:'whatsapp',sourcePageType:'home',sourcePageSlug:'stock-request',message:"Hi VapeStockHub, I'm sourcing wholesale vape stock. Please help me find available lots."})} className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-background">Request via WhatsApp</a>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Quick Links Section */}
      <section className="mx-auto w-full max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/market" className="p-4 rounded-xl border border-border bg-surface hover:border-teal-DEFAULT/50 transition-colors group">
            <h3 className="text-sm font-semibold group-hover:text-teal-DEFAULT transition-colors">Browse by Market →</h3>
            <p className="text-muted text-sm mt-2">Find wholesale vape stock for your target market, sourcing route, and current regional demand.</p>
          </Link>
          <Link href="/brand" className="p-4 rounded-xl border border-border bg-surface hover:border-teal-DEFAULT/50 transition-colors group">
            <h3 className="text-sm font-semibold group-hover:text-teal-DEFAULT transition-colors">Browse by Brand →</h3>
            <p className="text-muted text-sm mt-2">Compare active wholesale inventory from brands currently available for inquiry and bulk sourcing.</p>
          </Link>
          <Link href="/price" className="p-4 rounded-xl border border-teal-DEFAULT/30 bg-teal-DEFAULT/5 hover:border-teal-DEFAULT transition-colors group relative overflow-hidden">
            <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-teal-DEFAULT"></div>
            <h3 className="text-sm font-semibold group-hover:text-teal-DEFAULT transition-colors">Browse by Price →</h3>
            <p className="text-muted text-sm mt-2">Screen bulk disposable vape stock by unit price, margin target, and clearance potential.</p>
          </Link>
        </div>
      </section>
      
      {/* Latest Inventory Section */}
      {latestItems.length > 0 && (
      <section className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl font-bold">Latest Active Inventory</h2>
            <p className="text-muted mt-1">Recently added wholesale lots.</p>
          </div>
          <Link href="/inventory" className="text-teal-DEFAULT font-medium hover:text-teal-hover hidden sm:block">
            View All →
          </Link>
        </div>
        <div data-home-latest className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {latestItems.map((item) => (
            <InventoryCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      )}
      {pastItems.length > 0 && (
        <section className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold">Past stock</h2>
            <Link href="/inventory" className="text-sm font-medium text-teal-DEFAULT hover:text-teal-hover">View all →</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pastItems.map((item) => <InventoryCard key={item.id} item={item} />)}
          </div>
        </section>
      )}
      {/* How it Works Section */}
      <section className="w-full py-16 px-4 bg-surface border-t border-b border-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How VapeStockHub Works</h2>
            <p className="text-muted max-w-2xl mx-auto">A streamlined B2B workflow for buyers who need to move from wholesale inventory discovery to direct supplier inquiry fast.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="p-6">
              <div className="w-16 h-16 mx-auto bg-teal-DEFAULT/10 text-teal-DEFAULT rounded-full flex items-center justify-center text-2xl font-bold mb-4">1</div>
              <h3 className="text-xl font-bold mb-2">Find Active Stock</h3>
              <p className="text-muted">Browse current wholesale inventory by market, brand, or price band and focus on listings that match your sourcing target.</p>
            </div>
            <div className="p-6">
              <div className="w-16 h-16 mx-auto bg-teal-DEFAULT/10 text-teal-DEFAULT rounded-full flex items-center justify-center text-2xl font-bold mb-4">2</div>
              <h3 className="text-xl font-bold mb-2">Review Key Terms</h3>
              <p className="text-muted">Check quantity, MOQ, warehouse, market fit, and price visibility before deciding which inventory to pursue.</p>
            </div>
            <div className="p-6">
              <div className="w-16 h-16 mx-auto bg-teal-DEFAULT/10 text-teal-DEFAULT rounded-full flex items-center justify-center text-2xl font-bold mb-4">3</div>
              <h3 className="text-xl font-bold mb-2">Send Your Inquiry</h3>
              <p className="text-muted">Open Telegram or WhatsApp with pre-filled context, confirm availability, and continue the deal discussion directly.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="w-full py-16 px-4 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Frequently Asked Questions</h2>
          <p className="text-muted">Key details for buyers using VapeStockHub to source wholesale inventory and move into direct inquiry.</p>
        </div>
        <div className="space-y-6">
          <div className="p-6 bg-surface border border-border rounded-xl">
            <h3 className="text-lg font-bold mb-2">Where can I find cheap disposable vapes in bulk?</h3>
            <p className="text-muted">
              Start from the <Link href="/price/under-3" className="text-teal-DEFAULT hover:text-teal-hover">budget and clearance price band</Link>, then confirm MOQ, live price, remaining quantity, and warehouse availability before sourcing.
            </p>
          </div>
          <div className="p-6 bg-surface border border-border rounded-xl">
            <h3 className="text-lg font-bold mb-2">Do you offer wholesale disposable vapes for bulk buyers?</h3>
            <p className="text-muted">Yes. VapeStockHub is built for B2B buyers reviewing wholesale disposable vape stock, MOQ, price visibility, market fit, and direct inquiry options.</p>
          </div>
          <div className="p-6 bg-surface border border-border rounded-xl">
            <h3 className="text-lg font-bold mb-2">Why do some vape listings mention Shenzhen, China, or overseas warehouses?</h3>
            <p className="text-muted">Warehouse and supply-side context helps buyers understand where active stock is held before asking about live availability, lead time, and sourcing fit.</p>
          </div>
          <div className="p-6 bg-surface border border-border rounded-xl">
            <h3 className="text-lg font-bold mb-2">Can I request live price and availability before ordering?</h3>
            <p className="text-muted">Yes. Open Telegram or WhatsApp from any listing to confirm live price, MOQ, remaining stock, warehouse location, and final commercial terms.</p>
          </div>
          <div className="p-6 bg-surface border border-border rounded-xl">
            <h3 className="text-lg font-bold mb-2">Are these listings for retail checkout?</h3>
            <p className="text-muted">No. VapeStockHub is an inventory discovery and inquiry-routing platform for lawful B2B sourcing conversations, not a retail cart or checkout store.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
