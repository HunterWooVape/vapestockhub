import Link from 'next/link'

import { getTrackedContactHref, siteConfig } from '@/lib/site'

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface/50">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-teal-DEFAULT">
                <span className="text-sm font-extrabold text-background">V</span>
              </div>
              <span className="text-lg font-extrabold tracking-tight">
                VapeStock<span className="text-teal-DEFAULT">Hub</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-6 text-muted">
              A live B2B vape clearance and closeout inventory desk. Track wholesale lots by warehouse, brand, and clearance price band before moving into direct inquiry.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold text-foreground">Quick Links</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/inventory" className="transition-colors hover:text-foreground">Live Wholesale Stock</Link></li>
              <li><Link href="/price/under-3" className="transition-colors hover:text-foreground">Clearance Under $3</Link></li>
              <li><Link href="/brand" className="transition-colors hover:text-foreground">Browse by Brand</Link></li>
              <li><Link href="/price" className="transition-colors hover:text-foreground">Price Bands</Link></li>
              <li><Link href="/blog" className="transition-colors hover:text-foreground">Sourcing Guides</Link></li>
              <li><Link href="/about" className="transition-colors hover:text-foreground">About</Link></li>
              <li><Link href="/contact" className="transition-colors hover:text-foreground">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold text-foreground">Direct Desk</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <a
                  href={getTrackedContactHref({ channel: 'telegram', sourcePageType: 'contact', sourcePageSlug: 'footer' })}
                  className="transition-colors hover:text-teal-DEFAULT"
                >
                  Telegram Clearance Desk
                </a>
              </li>
              <li>
                <a
                  href={getTrackedContactHref({ channel: 'whatsapp', sourcePageType: 'contact', sourcePageSlug: 'footer' })}
                  className="transition-colors hover:text-teal-DEFAULT"
                >
                  WhatsApp Wholesale Sales
                </a>
              </li>
              <li>
                <a href={`mailto:${siteConfig.contactEmail}`} className="transition-colors hover:text-foreground">
                  {siteConfig.contactEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-xs text-muted md:flex-row">
          <p>© {new Date().getFullYear()} VapeStockHub. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/terms" className="transition-colors hover:text-foreground">Terms of Service</Link>
            <Link href="/shipping-returns" className="transition-colors hover:text-foreground">Shipping &amp; Returns</Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">Privacy Policy</Link>
            <Link href="/compliance" className="transition-colors hover:text-foreground">Compliance</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
