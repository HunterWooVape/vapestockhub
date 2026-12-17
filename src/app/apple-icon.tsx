import { ImageResponse } from 'next/og'

import { VSH_MARK_LEFT_PATH, VSH_MARK_RIGHT_PATH } from '@/components/brand/VapeStockHubLogo'

export const size = {
  width: 180,
  height: 180,
}

export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 76% 20%, rgba(34,199,169,0.24) 0%, rgba(11,15,20,0) 62%), #0B0F14',
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 116 100"
          width="112"
          height="96"
          style={{ marginTop: 6 }}
        >
          <path d={VSH_MARK_LEFT_PATH} fill="#FFFFFF" />
          <path d={VSH_MARK_RIGHT_PATH} fill="#22C7A9" />
        </svg>
      </div>
    ),
    size
  )
}
