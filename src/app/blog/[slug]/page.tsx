import { ArrowRight, CalendarDays, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import InventoryCard from '@/components/inventory/InventoryCard'
import { blogArticles, getBlogArticle } from '@/lib/blog'
import { buildBlogArticleJsonLd, buildBlogFaqJsonLd, selectBlogRelatedStock } from '@/lib/blog-seo'
import { getPublicInventory } from '@/lib/public-inventory'
import { BLOG_BASE_PATH, getTrackedContactHref, siteConfig, WHOLESALE_BASE_PATH } from '@/lib/site'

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
      canonical: `${siteConfig.url}${BLOG_BASE_PATH}/${article.slug}`,
    },
    robots: {
      index: article.indexable,
      follow: true,
    },
    openGraph: {
      title: `${article.title} | VapeStockHub`,
      description: article.description,
      url: `${siteConfig.url}${BLOG_BASE_PATH}/${article.slug}`,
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

  const inquiryMessage = `Hi VapeStockHub, I read "${article.title}" and want current wholesale pricing and availability.`
  const articleJsonLd = buildBlogArticleJsonLd(article)
  const faqJsonLd = buildBlogFaqJsonLd(article)

  return (
    <main className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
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
        <header className="rounded-2xl border border-border bg-surface p-8 sm:p-12">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {article.date}
            </span>
            <span className="rounded-full border border-teal-DEFAULT/30 bg-teal-DEFAULT/10 px-2.5 py-1 font-medium text-teal-DEFAULT">
              {article.articleType}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight md:text-5xl">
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
              Telegram
            </a>
          </div>
        </header>

        {matchedLots.length > 0 ? (
          <section className="rounded-2xl border border-teal-DEFAULT/30 bg-surface/50 p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-xl font-bold sm:text-2xl">
                {hasTargeting ? 'Matching Wholesale Vapes Available' : 'Available Wholesale Vapes'}
              </h2>
              <Link href={WHOLESALE_BASE_PATH} className="text-sm font-semibold text-teal-DEFAULT hover:text-teal-hover">
                View all wholesale →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {matchedLots.map((item) => (
                <InventoryCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        ) : hasTargeting ? (
          <section className="space-y-6 rounded-2xl border border-border bg-surface/60 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  No exact matches active right now
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-muted">
                  Send your target brand, price range, and warehouse preference to check incoming supply.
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
                Inquire on Telegram
              </a>
            </div>

            {otherLiveLots.length > 0 && (
              <div className="border-t border-border pt-6">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    Other Available Wholesale Vapes
                  </h3>
                  <Link href={WHOLESALE_BASE_PATH} className="text-xs font-semibold text-teal-DEFAULT hover:text-teal-hover">
                    All wholesale →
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
                <p key={paragraph} className="leading-7 text-muted">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <section className="flex flex-col gap-5 rounded-2xl border border-teal-DEFAULT/30 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-bold">
              Request the live wholesale sheet
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Send your target brand, quantity, and warehouse preference on Telegram or WhatsApp.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <a
              href={getTrackedContactHref({
                channel: 'telegram',
                sourcePageType: 'blog',
                sourcePageSlug: `${article.slug}-footer`,
                message: inquiryMessage,
              })}
              className="inline-flex items-center justify-center rounded-xl bg-teal-DEFAULT px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
            >
              Telegram
            </a>
            <a
              href={getTrackedContactHref({
                channel: 'whatsapp',
                sourcePageType: 'blog',
                sourcePageSlug: `${article.slug}-footer`,
                message: inquiryMessage,
              })}
              className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface"
            >
              WhatsApp
            </a>
          </div>
        </section>

        <section className="space-y-4 border-t border-border pt-8">
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {article.faqs.map((faq) => (
              <div key={faq.question} className="rounded-xl border border-border bg-surface p-5">
                <h3 className="text-base font-bold">{faq.question}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </main>
  )
}
