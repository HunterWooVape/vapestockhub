import { ArrowRight, CalendarDays, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import InventoryCard from '@/components/inventory/InventoryCard'
import { blogArticles, getBlogArticle } from '@/lib/blog'
import { buildBlogArticleJsonLd, buildBlogFaqJsonLd, selectBlogRelatedStock } from '@/lib/blog-seo'
import { getPublicInventory } from '@/lib/public-inventory'
import { getTrackedContactHref, siteConfig } from '@/lib/site'

export const revalidate = 300

export function generateStaticParams() {
  return blogArticles.map((article) => ({
    slug: article.slug,
  }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const article = getBlogArticle(slug)

  if (!article) {
    return {
      title: 'Guide Not Found | VapeStockHub',
    }
  }

  return {
    title: `${article.title} | VapeStockHub`,
    description: article.description,
    alternates: {
      canonical: `${siteConfig.url}/blog/${article.slug}`,
    },
    robots: {
      index: article.indexable,
      follow: true,
    },
    openGraph: {
      title: `${article.title} | VapeStockHub`,
      description: article.description,
      url: `${siteConfig.url}/blog/${article.slug}`,
      siteName: siteConfig.name,
      type: 'article',
      publishedTime: article.date,
      images: [
        {
          url: `${siteConfig.url}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
  }
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = getBlogArticle(slug)

  if (!article) {
    notFound()
  }

  const allPublic = await getPublicInventory()
  const { hasTargeting, matchedLots, otherLiveLots } = selectBlogRelatedStock(article, allPublic, 3)

  const inquiryMessage = `Hi VapeStockHub, I am reading your guide "${article.title}" and want to ask about current wholesale clearance stock.`
  const articleJsonLd = buildBlogArticleJsonLd(article)
  const faqJsonLd = buildBlogFaqJsonLd(article)

  return (
    <main className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <article className="mx-auto max-w-4xl space-y-10">
        <header className="border border-border bg-surface rounded-2xl p-8 sm:p-12">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {article.date}
            </span>
            <span className="rounded-full border border-teal-DEFAULT/30 bg-teal-DEFAULT/10 px-2.5 py-1 text-teal-DEFAULT font-medium">
              {article.articleType}
            </span>
            <span className="rounded-full border border-border bg-background px-2.5 py-1">
              {article.primaryKeyword}
            </span>
          </div>
          <h1 className="mt-4 text-3xl md:text-5xl font-bold leading-tight">
            {article.title}
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted">
            {article.description}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={article.ctaTarget}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-DEFAULT px-5 py-3 font-bold text-background transition-colors hover:bg-teal-hover"
            >
              {article.ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={getTrackedContactHref({
                channel: 'telegram',
                sourcePageType: 'blog',
                sourcePageSlug: article.slug,
                message: inquiryMessage,
              })}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 py-3 font-semibold text-foreground transition-colors hover:bg-surface"
            >
              <MessageCircle className="h-4 w-4" />
              Request live stock sheet
            </a>
          </div>
        </header>

        {matchedLots.length > 0 ? (
          <section className="rounded-2xl border border-teal-DEFAULT/30 bg-surface/50 p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-DEFAULT">
                  {hasTargeting ? 'Matched Live Clearance Stock' : 'Live Clearance Stock in Focus'}
                </p>
                <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                  {hasTargeting ? 'Active Wholesale Lots Matching This Guide' : 'Active Wholesale Lots Available Now'}
                </h2>
              </div>
              <Link href="/inventory" className="text-sm font-semibold text-teal-DEFAULT hover:text-teal-hover">
                View all live stock →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {matchedLots.map((item) => (
                <InventoryCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        ) : hasTargeting ? (
          <section className="rounded-2xl border border-border bg-surface/60 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                  Live Guide Filter Status
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  No active lots currently match this guide&apos;s exact filter
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-muted">
                  Clearance lots move quickly. Message our sourcing desk with your target brand, price ceiling, and warehouse preference to receive incoming sheets first.
                </p>
              </div>
              <a
                href={getTrackedContactHref({
                  channel: 'telegram',
                  sourcePageType: 'blog',
                  sourcePageSlug: `${article.slug}-empty-match`,
                  message: inquiryMessage,
                })}
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-teal-DEFAULT px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
              >
                Request Matching Stock
              </a>
            </div>

            {otherLiveLots.length > 0 && (
              <div className="border-t border-border pt-6">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                      Outside This Guide&apos;s Exact Filter
                    </p>
                    <h3 className="mt-0.5 text-base font-bold text-foreground">
                      Other Live Lots Available Now
                    </h3>
                  </div>
                  <Link href="/inventory" className="text-xs font-semibold text-teal-DEFAULT hover:text-teal-hover">
                    Browse all live stock →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {otherLiveLots.map((item) => (
                    <InventoryCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : null}

        <div className="space-y-8">
          {article.sections.map((section) => (
            <section key={section.heading} className="space-y-4">
              <h2 className="text-2xl font-bold">{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-muted leading-7">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <section className="rounded-2xl border border-teal-DEFAULT/30 bg-surface p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-DEFAULT">
              Fast-Moving Closeout Alerts
            </p>
            <h2 className="mt-1 text-xl font-bold">
              Get fresh clearance stock sheets before lots sell out
            </h2>
            <p className="mt-2 text-sm text-muted max-w-xl">
              Send your target brands, quantity range, and warehouse preference on Telegram or WhatsApp for priority closeout updates.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={getTrackedContactHref({
                channel: 'telegram',
                sourcePageType: 'blog',
                sourcePageSlug: `${article.slug}-footer`,
                message: inquiryMessage,
              })}
              className="inline-flex items-center justify-center rounded-xl bg-teal-DEFAULT px-5 py-3 text-sm font-bold text-background hover:bg-teal-hover transition-colors"
            >
              Telegram Desk
            </a>
            <a
              href={getTrackedContactHref({
                channel: 'whatsapp',
                sourcePageType: 'blog',
                sourcePageSlug: `${article.slug}-footer`,
                message: inquiryMessage,
              })}
              className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground hover:bg-surface transition-colors"
            >
              WhatsApp Desk
            </a>
          </div>
        </section>

        <section className="border border-border bg-surface rounded-2xl p-6 sm:p-8">
          <h2 className="text-2xl font-bold">Buyer FAQ</h2>
          <div className="mt-5 grid grid-cols-1 gap-4">
            {article.faqs.map((faq) => (
              <div key={faq.question} className="rounded-xl border border-border bg-background p-5">
                <h3 className="font-bold">{faq.question}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </main>
  )
}
