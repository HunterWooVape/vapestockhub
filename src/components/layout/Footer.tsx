import Link from 'next/link'

import {
  BLOG_BASE_PATH,
  BRAND_BASE_PATH,
  CLEARANCE_PATH,
  getTrackedContactHref,
  PRICE_BASE_PATH,
  siteConfig,
  WHOLESALE_BASE_PATH,
} from '@/lib/site'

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
              B2B wholesale disposable vapes and clearance deals across global warehouses. Direct Telegram and WhatsApp inquiry.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold text-foreground">Wholesale</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href={WHOLESALE_BASE_PATH} className="transition-colors hover:text-foreground">Wholesale Vapes</Link></li>
              <li><Link href={CLEARANCE_PATH} className="transition-colors hover:text-foreground">Clearance Vapes</Link></li>
              <li><Link href={BRAND_BASE_PATH} className="transition-colors hover:text-foreground">Brands</Link></li>
              <li><Link href={PRICE_BASE_PATH} className="transition-colors hover:text-foreground">Price Ranges</Link></li>
              <li><Link href={BLOG_BASE_PATH} className="transition-colors hover:text-foreground">Guides</Link></li>
              <li><Link href="/about" className="transition-colors hover:text-foreground">About</Link></li>
              <li><Link href="/contact" className="transition-colors hover:text-foreground">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold text-foreground">Contact</h4>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <a
                  href={getTrackedContactHref({ channel: 'telegram', sourcePageType: 'contact', sourcePageSlug: 'footer' })}
                  className="transition-colors hover:text-teal-DEFAULT"
                >
                  Telegram
                </a>
              </li>
              <li>
                <a
                  href={getTrackedContactHref({ channel: 'whatsapp', sourcePageType: 'contact', sourcePageSlug: 'footer' })}
                  className="transition-colors hover:text-teal-DEFAULT"
                >
                  WhatsApp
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
