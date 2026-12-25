import { ImageResponse } from 'next/og';

export const alt = 'Koma — Biblioteca Unificada de Filmes, Séries e Anime';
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
          backgroundColor: '#080705',
          backgroundImage:
            'radial-gradient(circle at 86% 18%, rgba(145, 47, 64, 0.34), transparent 55%), radial-gradient(circle at 12% 84%, rgba(112, 38, 50, 0.28), transparent 55%)',
          color: '#FFFFFA',
          padding: '56px 64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <svg
              width="50"
              height="50"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient
                  id="koma-og-bg"
                  x1="3"
                  y1="2"
                  x2="37"
                  y2="38"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#A9394C" />
                  <stop offset="52%" stopColor="#912F40" />
                  <stop offset="100%" stopColor="#631F2B" />
                </linearGradient>
              </defs>
              <path
                d="M10 2H31L38 9V30C38 34.4183 34.4183 38 30 38H9L2 31V10C2 5.58172 5.58172 2 10 2Z"
                fill="url(#koma-og-bg)"
              />
              <path
                d="M10.4 3.4H30.3L36.6 9.7V29.6C36.6 33.466 33.466 36.6 29.6 36.6H9.7L3.4 30.3V10.4C3.4 6.53401 6.53401 3.4 10.4 3.4Z"
                stroke="#FFFFFA"
                strokeOpacity="0.26"
                strokeWidth="1"
              />
              <path
                d="M9.8 12.4L11.8 10.4H15.2V29.6H9.8V12.4Z"
                fill="#FFFFFA"
              />
              <path
                d="M17 20L24.8 10.4H30.2L22.6 19.9L30.4 29.6H24.8L17 20Z"
                fill="#FFFFFA"
              />
              <path
                d="M32.8 2.6Q32.8 7.2 37.4 7.2Q32.8 7.2 32.8 11.8Q32.8 7.2 28.2 7.2Q32.8 7.2 32.8 2.6Z"
                fill="#EAB34B"
              />
            </svg>
            <div style={{ display: 'flex', alignItems: 'flex-start' }}>
              <span
                style={{
                  fontSize: '34px',
                  fontWeight: 800,
                  letterSpacing: '-0.04em',
                  color: '#FFFFFA',
                  lineHeight: 1,
                }}
              >
                KO
              </span>
              <span
                style={{
                  fontSize: '34px',
                  fontWeight: 800,
                  letterSpacing: '-0.04em',
                  color: '#DF5B72',
                  lineHeight: 1,
                }}
              >
                MA
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 12 12"
                fill="none"
                style={{ marginLeft: '3px', marginTop: '-4px' }}
              >
                <path
                  d="M6 0.5Q6 6 11.5 6Q6 6 6 11.5Q6 6 0.5 6Q6 6 6 0.5Z"
                  fill="#EAB34B"
                />
              </svg>
            </div>
          </div>

          <div
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(145, 47, 64, 0.55)',
              backgroundColor: '#101014',
              color: '#DF5B72',
              fontSize: '13px',
              letterSpacing: '0.14em',
              fontWeight: 700,
            }}
          >
            VELVET CINEMA STUDIO
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '22px',
            maxWidth: '1000px',
          }}
        >
          <div
            style={{
              fontSize: '66px',
              fontWeight: 800,
              letterSpacing: '-0.035em',
              color: '#FFFFFA',
              lineHeight: 1.06,
            }}
          >
            O teu diário visual, sem fragmentação.
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#B4B6C2',
              lineHeight: 1.35,
            }}
          >
            Filmes · Séries · Anime — TMDB + AniList · SQL Stats · Perfis
            Públicos
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              height: '10px',
              width: '100%',
              borderRadius: '999px',
              overflow: 'hidden',
              backgroundColor: '#181920',
            }}
          >
            <div style={{ flex: 1, backgroundColor: '#DF5B72' }} />
            <div style={{ flex: 1, backgroundColor: '#63B3ED' }} />
            <div style={{ flex: 1, backgroundColor: '#C084FC' }} />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '16px',
              color: '#B4B6C2',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '26px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#DF5B72',
                  }}
                />
                <span>Filmes</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#63B3ED',
                  }}
                />
                <span>Séries</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#C084FC',
                  }}
                />
                <span>Anime</span>
              </div>
            </div>

            <span style={{ color: '#FFFFFA', fontWeight: 700 }}>
              koma-list.vercel.app
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
