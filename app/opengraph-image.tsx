import { ImageResponse } from 'next/og';

export const alt = 'Crackrr — JEE MCQ Practice & Diagnostic Mastery';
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
          padding: '80px',
          backgroundColor: '#080a0e',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* Ambient background accents */}
        <div
          style={{
            position: 'absolute',
            top: '-100px',
            right: '-100px',
            width: '600px',
            height: '600px',
            borderRadius: '100%',
            background: 'radial-gradient(circle, rgba(255,158,79,0.2) 0%, rgba(8,10,14,0) 70%)',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-150px',
            left: '-100px',
            width: '500px',
            height: '500px',
            borderRadius: '100%',
            background: 'radial-gradient(circle, rgba(22,207,217,0.15) 0%, rgba(8,10,14,0) 70%)',
            display: 'flex',
          }}
        />

        {/* Top Header: Logo & Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: 48,
              fontWeight: 800,
              letterSpacing: '-1.5px',
            }}
          >
            <span>crackrr</span>
            <span style={{ color: '#ff9e4f', marginLeft: '4px' }}>•</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '8px 20px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              fontSize: 18,
              color: '#fff9d9',
              fontFamily: 'monospace',
            }}
          >
            <span>JEE MAIN &amp; ADVANCED</span>
          </div>
        </div>

        {/* Hero Title & Subtitle */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'wrap',
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: '-2px',
              maxWidth: '950px',
            }}
          >
            <span>Practice smarter. Get better.&nbsp;</span>
            <span style={{ color: '#ff9e4f' }}>Faster.</span>
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: 26,
              color: '#94a3b8',
              lineHeight: 1.4,
              maxWidth: '850px',
            }}
          >
            <span>
              Targeted JEE practice platform with authentic PYQs, atomic answer validation,
              chapter-level diagnostics, and intelligent spaced revision.
            </span>
          </div>
        </div>

        {/* Footer Feature Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            width: '100%',
          }}
        >
          {['Verified PYQs', 'Atomic Validation', 'Weak Concept Analysis', 'Smart Revision'].map(
            (tag) => (
              <div
                key={tag}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 22px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: 16,
                  color: '#e2e8f0',
                  fontWeight: 600,
                }}
              >
                <span>{tag}</span>
              </div>
            )
          )}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
