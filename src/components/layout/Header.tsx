import Link from 'next/link'
import { Flame, Send } from 'lucide-react'

import {
  BLOG_BASE_PATH,
  BRAND_BASE_PATH,
  CLEARANCE_PATH,
  getTrackedContactHref,
  WHOLESALE_BASE_PATH,
} from '@/lib/site'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-DEFAULT">
            <span className="text-lg font-extrabold text-background">V</span>
          </div>
          <span className="hidden text-lg font-extrabold tracking-tight sm:block">
            VapeStock<span className="text-teal-DEFAULT">Hub</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 whitespace-nowrap md:flex lg:gap-7">
          <Link href={WHOLESALE_BASE_PATH} className="text-sm font-medium text-foreground/90 transition-colors hover:text-teal-DEFAULT">
            Wholesale
          </Link>
          <Link
            href={CLEARANCE_PATH}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-300 transition-colors hover:text-rose-200"
          >
            <Flame className="size-3.5 text-rose-400" aria-hidden="true" />
            Clearance
          </Link>
          <Link href={BRAND_BASE_PATH} className="text-sm font-medium text-muted transition-colors hover:text-foreground">
            Brands
          </Link>
          <Link href={BLOG_BASE_PATH} className="text-sm font-medium text-muted transition-colors hover:text-foreground">
            Guides
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <a
            href={getTrackedContactHref({
              channel: 'telegram',
              sourcePageType: 'home',
              sourcePageSlug: 'header-alerts',
              message: "Hi VapeStockHub, please send me your latest wholesale disposable vape sheet.",
            })}
            className="hidden items-center gap-1.5 rounded-lg border border-teal-DEFAULT/40 bg-teal-DEFAULT/10 px-3.5 py-2 text-xs font-semibold text-teal-DEFAULT transition-colors hover:bg-teal-DEFAULT/20 sm:inline-flex"
          >
            <Send className="size-3.5" aria-hidden="true" />
            Telegram
          </a>
          <Link
            href={WHOLESALE_BASE_PATH}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-teal-DEFAULT px-3.5 py-2 text-xs font-bold text-background transition-colors hover:bg-teal-hover sm:px-4 sm:text-sm"
          >
            Wholesale
          </Link>
        </div>
      </div>
    </header>
  )
}
