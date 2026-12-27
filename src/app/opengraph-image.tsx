import { ImageResponse } from 'next/og';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from '@/lib/seo/site';

export const alt = 'Bazaario – Hyperlocal Marketplace';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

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
          padding: '72px',
          color: 'white',
          background: 'linear-gradient(135deg, #042d1f 0%, #047857 55%, #10b981 100%)',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div
            style={{
              width: '96px',
              height: '96px',
              borderRadius: '28px',
              background: 'white',
              color: '#047857',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '64px',
              fontWeight: 900,
            }}
          >
            B
          </div>
          <div style={{ fontSize: '44px', fontWeight: 800, letterSpacing: '-1px' }}>{SITE_NAME}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <div style={{ fontSize: '82px', lineHeight: 1.02, fontWeight: 900, letterSpacing: '-2px' }}>
            Shop local stores near you
          </div>
          <div style={{ fontSize: '30px', lineHeight: 1.35, color: '#d1fae5', maxWidth: '920px' }}>
            {SITE_DESCRIPTION}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', fontSize: '22px', fontWeight: 700 }}>
          <div
            style={{
              borderRadius: '999px',
              padding: '12px 22px',
              background: 'rgba(255,255,255,0.16)',
            }}
          >
            Groceries
          </div>
          <div
            style={{
              borderRadius: '999px',
              padding: '12px 22px',
              background: 'rgba(255,255,255,0.16)',
            }}
          >
            Electronics
          </div>
          <div
            style={{
              borderRadius: '999px',
              padding: '12px 22px',
              background: 'rgba(255,255,255,0.16)',
            }}
          >
            Fashion
          </div>
          <div
            style={{
              borderRadius: '999px',
              padding: '12px 22px',
              background: 'rgba(255,255,255,0.16)',
            }}
          >
            {SITE_TAGLINE}
          </div>
        </div>
      </div>
    ),
    size
  );
}
