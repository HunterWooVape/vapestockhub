import { ArrowRight, CalendarDays } from 'lucide-react'
import Link from 'next/link'

import { blogArticles } from '@/lib/blog'
import { BLOG_BASE_PATH } from '@/lib/site'

const hasIndexableArticles = blogArticles.some((article) => article.indexable)

export const metadata = {
  title: 'Wholesale Vape Sourcing Guides | VapeStockHub',
  description:
    'B2B guides on wholesale disposable vapes, clearance deals under $3, alternative sourcing, and warehouse fulfillment.',
  alternates: {
    canonical: BLOG_BASE_PATH,
  },
  robots: {
    index: hasIndexableArticles,
    follow: true,
  },
}

export default function BlogIndexPage() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-border bg-surface p-8 sm:p-12">
        <h1 className="text-3xl font-bold md:text-5xl">
          Wholesale Vape Sourcing Guides
        </h1>
        <p className="mt-4 max-w-3xl text-base text-muted sm:text-lg">
          B2B sourcing guides for wholesale disposable vapes, clearance deals, and warehouse comparison.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {blogArticles.map((article) => (
          <article key={article.slug} className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" />
                {article.date}
              </span>
              <span className="rounded-full border border-border bg-background px-2.5 py-1">
                {article.articleType}
              </span>
            </div>
            <h2 className="mt-4 text-2xl font-bold">
              <Link href={`${BLOG_BASE_PATH}/${article.slug}`} className="transition-colors hover:text-teal-DEFAULT">
                {article.title}
              </Link>
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              {article.description}
            </p>
            <Link
              href={`${BLOG_BASE_PATH}/${article.slug}`}
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-teal-DEFAULT hover:text-teal-hover"
            >
              Read guide
              <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </section>
    </main>
  )
}
