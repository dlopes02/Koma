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
          backgroundColor: '#09090D',
          color: '#F5F0E6',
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
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                backgroundColor: '#FF4632',
                color: '#FFF8F5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: 800,
              }}
            >
              K
            </div>
            <span
              style={{
                fontSize: '32px',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#F5F0E6',
              }}
            >
              Koma
            </span>
          </div>

          <div
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 70, 50, 0.45)',
              backgroundColor: '#111118',
              color: '#FF5A45',
              fontSize: '13px',
              letterSpacing: '0.14em',
              fontWeight: 700,
            }}
          >
            NEO-EDITORIAL CINEMA STUDIO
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
              color: '#F5F0E6',
              lineHeight: 1.06,
            }}
          >
            O teu diário visual, sem fragmentação.
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#A7A1B2',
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
              backgroundColor: '#181823',
            }}
          >
            <div style={{ flex: 1, backgroundColor: '#FF5A45' }} />
            <div style={{ flex: 1, backgroundColor: '#22D3EE' }} />
            <div style={{ flex: 1, backgroundColor: '#D946EF' }} />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '16px',
              color: '#A7A1B2',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '26px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#FF5A45',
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
                    backgroundColor: '#22D3EE',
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
                    backgroundColor: '#D946EF',
                  }}
                />
                <span>Anime</span>
              </div>
            </div>

            <span style={{ color: '#F5F0E6', fontWeight: 700 }}>
              koma-list.vercel.app
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
