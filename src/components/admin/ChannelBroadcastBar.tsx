'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Copy, ExternalLink } from 'lucide-react'

type CopyTarget = 'url' | 'telegram' | 'whatsapp'

type ChannelBroadcastBarProps = {
  listingUrl: string
  telegram: string
  whatsapp: string
  wholesalePath: string
  variant?: 'published' | 'live'
}

export default function ChannelBroadcastBar({
  listingUrl,
  telegram,
  whatsapp,
  wholesalePath,
  variant = 'live',
}: ChannelBroadcastBarProps) {
  const [copied, setCopied] = useState<CopyTarget | null>(null)

  async function copyText(target: CopyTarget, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(target)
      window.setTimeout(() => {
        setCopied((current) => (current === target ? null : current))
      }, 2000)
    } catch {
      // Clipboard API may be unavailable in restricted contexts; user can expand the preview box.
    }
  }

  const buttonClass =
    'inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-teal-DEFAULT/50 hover:text-teal-DEFAULT'

  return (
    <section
      className={`rounded-xl border p-4 ${
        variant === 'published'
          ? 'border-teal-DEFAULT/45 bg-teal-DEFAULT/10'
          : 'border-border bg-surface'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span>{variant === 'published' ? '已发布上线' : '渠道分发'}</span>
          <span className="truncate font-mono text-xs font-normal text-muted">
            {wholesalePath}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={wholesalePath}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass}
          >
            查看前台
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => void copyText('url', listingUrl)}
            className={buttonClass}
          >
            {copied === 'url' ? (
              <Check className="size-3.5 text-teal-DEFAULT" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            {copied === 'url' ? '已复制链接' : '复制链接'}
          </button>

          <button
            type="button"
            onClick={() => void copyText('telegram', telegram)}
            className={buttonClass}
          >
            {copied === 'telegram' ? (
              <Check className="size-3.5 text-teal-DEFAULT" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            {copied === 'telegram' ? '已复制 TG 快报' : '复制 Telegram 快报'}
          </button>

          <button
            type="button"
            onClick={() => void copyText('whatsapp', whatsapp)}
            className={buttonClass}
          >
            {copied === 'whatsapp' ? (
              <Check className="size-3.5 text-teal-DEFAULT" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            {copied === 'whatsapp' ? '已复制 WA 简版' : '复制 WhatsApp 简版'}
          </button>
        </div>
      </div>

      <details className="mt-3" open={variant === 'published'}>
        <summary className="cursor-pointer text-xs text-muted hover:text-foreground">
          查看群发话术全文
        </summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Telegram
            </div>
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-xs text-foreground/90">
              {telegram}
            </pre>
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              WhatsApp
            </div>
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-xs text-foreground/90">
              {whatsapp}
            </pre>
          </div>
        </div>
      </details>
    </section>
  )
}
