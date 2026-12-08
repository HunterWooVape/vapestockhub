import { ImageResponse } from 'next/og'

export const alt = 'VapeStockHub — Global B2B Vape Clearance & Wholesale Inventory Desk'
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
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #0B0F14 0%, #111827 65%, #0D1F22 100%)',
          color: '#E5E7EB',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: '#111827',
              border: '2px solid #22C7A9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#22C7A9',
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            V
          </div>
          <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', color: '#F9FAFB' }}>
            VapeStockHub
          </span>
          <span
            style={{
              marginLeft: 12,
              padding: '6px 14px',
              borderRadius: 999,
              border: '1px solid rgba(34, 199, 169, 0.45)',
              background: 'rgba(34, 199, 169, 0.14)',
              color: '#22C7A9',
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            LIVE B2B CLEARANCE DESK
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 960 }}>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.12, color: '#FFFFFF' }}>
            Global Wholesale Vape Clearance & Closeout Inventory
          </div>
          <div style={{ fontSize: 26, lineHeight: 1.4, color: '#9CA3AF' }}>
            Verified factory closeouts, under-$3 bulk lots, and direct warehouse stock sheets for B2B buyers.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 20, color: '#22C7A9' }}>
          <span>www.vapestockhub.com</span>
          <span style={{ color: '#9CA3AF' }}>Direct Telegram & WhatsApp Sourcing Desk</span>
        </div>
      </div>
    ),
    size
  )
}
