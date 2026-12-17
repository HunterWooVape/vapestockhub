import { ImageResponse } from 'next/og'

import { VSH_MARK_LEFT_PATH, VSH_MARK_RIGHT_PATH } from '@/components/brand/VapeStockHubLogo'

export const alt = 'VapeStockHub — Wholesale Disposable Vapes & Clearance Supplier'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'radial-gradient(circle at 82% 24%, rgba(34, 199, 169, 0.20) 0%, rgba(11, 15, 20, 0) 56%), linear-gradient(135deg, #0B0F14 0%, #0E1520 68%, #0C1C1F 100%)',
          color: '#E5E7EB',
          fontFamily: 'sans-serif',
          overflow: 'hidden',
        }}
      >
        {/* Background architectural brand mark watermark */}
        <div
          style={{
            position: 'absolute',
            right: 52,
            top: 145,
            display: 'flex',
            opacity: 0.22,
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 100" width="380" height="328">
            <path d={VSH_MARK_LEFT_PATH} fill="#FFFFFF" opacity="0.45" />
            <path d={VSH_MARK_RIGHT_PATH} fill="#22C7A9" />
          </svg>
        </div>

        {/* Brand Lockup + B2B Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 100" width="46" height="40">
            <path d={VSH_MARK_LEFT_PATH} fill="#FFFFFF" />
            <path d={VSH_MARK_RIGHT_PATH} fill="#22C7A9" />
          </svg>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
            }}
          >
            <span>VapeStock</span>
            <span style={{ color: '#22C7A9', marginLeft: -2 }}>Hub</span>
          </div>
          <span
            style={{
              marginLeft: 14,
              padding: '6px 14px',
              borderRadius: 999,
              border: '1px solid rgba(34, 199, 169, 0.4)',
              background: 'rgba(34, 199, 169, 0.12)',
              color: '#22C7A9',
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            B2B WHOLESALE &amp; CLEARANCE
          </span>
        </div>

        {/* Hero Copy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 60,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
            }}
          >
            <span>Wholesale Disposable</span>
            <span style={{ color: '#22C7A9' }}>Vapes &amp; Clearance</span>
          </div>
          <div style={{ fontSize: 25, lineHeight: 1.42, color: '#9CA3AF' }}>
            Bulk warehouse stock, clearance deals under $3, and direct B2B supplier inquiry.
          </div>
        </div>

        {/* Footer Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 22,
            borderTop: '1px solid rgba(156, 163, 175, 0.18)',
            fontSize: 20,
            color: '#22C7A9',
          }}
        >
          <span style={{ fontWeight: 700 }}>www.vapestockhub.com</span>
          <span style={{ color: '#9CA3AF' }}>Telegram &amp; WhatsApp B2B Desk</span>
        </div>
      </div>
    ),
    size
  )
}
