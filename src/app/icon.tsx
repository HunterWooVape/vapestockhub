import { ImageResponse } from 'next/og'

import { VSH_MARK_LEFT_PATH, VSH_MARK_RIGHT_PATH } from '@/components/brand/VapeStockHubLogo'

export const size = {
  width: 32,
  height: 32,
}

export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 7,
          background: 'radial-gradient(circle at 76% 20%, rgba(34,199,169,0.22) 0%, rgba(11,15,20,0) 64%), #0B0F14',
          border: '1px solid rgba(34, 199, 169, 0.28)',
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 116 100"
          width="21"
          height="18"
          style={{ marginTop: 1 }}
        >
          <path d={VSH_MARK_LEFT_PATH} fill="#FFFFFF" />
          <path d={VSH_MARK_RIGHT_PATH} fill="#22C7A9" />
        </svg>
      </div>
    ),
    size
  )
}
