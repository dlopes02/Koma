import { ImageResponse } from 'next/og';
import {
  findPublicUserByUsername,
  getUserProfileStats,
} from '@/lib/users/profile.service';
import { usernameParamSchema } from '@/lib/validation/users';
import type {
  PublicUserProfileDTO,
  UserProfileStatsDTO,
} from '@/types/media';

export const alt = 'Perfil Público — Koma';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

function computeInitials(name: string, username: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((segment) => segment.length > 0);

  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }

  if (parts.length === 1 && parts[0] && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return username.slice(0, 2).toUpperCase();
}

function renderFallbackOgImage(): ImageResponse {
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                backgroundColor: '#FF4632',
                color: '#FFF8F5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '21px',
                fontWeight: 800,
              }}
            >
              K
            </div>
            <span
              style={{
                fontSize: '30px',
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
              padding: '8px 16px',
              borderRadius: '999px',
              border: '1px solid rgba(245, 240, 230, 0.16)',
              backgroundColor: '#111118',
              color: '#A7A1B2',
              fontSize: '14px',
              letterSpacing: '0.1em',
              fontWeight: 700,
            }}
          >
            FILMES · SÉRIES · ANIME
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              fontSize: '58px',
              fontWeight: 800,
              letterSpacing: '-0.035em',
              color: '#F5F0E6',
              lineHeight: 1.08,
            }}
          >
            Biblioteca visual unificada.
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#A7A1B2',
            }}
          >
            Acompanha filmes, séries e anime num único estúdio editorial.
          </div>
        </div>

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
      </div>
    ),
    { ...size },
  );
}

async function resolveOgProfileData(
  params: Promise<{ username: string }>,
): Promise<{ profile: PublicUserProfileDTO; stats: UserProfileStatsDTO } | null> {
  try {
    const { username } = await params;
    const parsed = usernameParamSchema.safeParse(username);
    if (!parsed.success) {
      return null;
    }

    const profile = await findPublicUserByUsername(parsed.data);
    if (!profile) {
      return null;
    }

    const stats = await getUserProfileStats(profile.id);
    return { profile, stats };
  } catch {
    return null;
  }
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const resolved = await resolveOgProfileData(params);
  if (!resolved) {
    return renderFallbackOgImage();
  }

  const { profile, stats } = resolved;
  const initials = computeInitials(profile.name, profile.username);

  const total = stats.totalEntries;
  const moviesCount = stats.byType.movie;
  const tvCount = stats.byType.tv;
  const animeCount = stats.byType.anime;

  const movieFlex = total > 0 ? Math.max(0, moviesCount) : 1;
  const tvFlex = total > 0 ? Math.max(0, tvCount) : 1;
  const animeFlex = total > 0 ? Math.max(0, animeCount) : 1;
  const hasAnyType = movieFlex + tvFlex + animeFlex > 0;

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
          padding: '52px 60px',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                backgroundColor: '#FF4632',
                color: '#FFF8F5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '21px',
                fontWeight: 800,
              }}
            >
              K
            </div>
            <span
              style={{
                fontSize: '30px',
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
            PERFIL PÚBLICO
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '28px',
          }}
        >
          <div
            style={{
              width: '96px',
              height: '96px',
              borderRadius: '24px',
              border: '2px solid rgba(255, 70, 50, 0.45)',
              backgroundColor: 'rgba(255, 70, 50, 0.14)',
              color: '#F5F0E6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              fontWeight: 800,
            }}
          >
            {initials}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div
              style={{
                fontSize: '50px',
                fontWeight: 800,
                letterSpacing: '-0.035em',
                color: '#F5F0E6',
                lineHeight: 1.08,
              }}
            >
              {profile.name.length > 28
                ? `${profile.name.slice(0, 28)}…`
                : profile.name}
            </div>
            <div
              style={{
                fontSize: '24px',
                color: '#A7A1B2',
              }}
            >
              @{profile.username}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '16px',
            width: '100%',
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 24px',
              borderRadius: '20px',
              backgroundColor: '#111118',
              border: '1px solid rgba(245, 240, 230, 0.12)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#6E687A',
                letterSpacing: '0.1em',
                fontWeight: 700,
              }}
            >
              OBRAS
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 800,
                color: '#F5F0E6',
              }}
            >
              {stats.totalEntries}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 24px',
              borderRadius: '20px',
              backgroundColor: '#111118',
              border: '1px solid rgba(245, 240, 230, 0.12)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#6E687A',
                letterSpacing: '0.1em',
                fontWeight: 700,
              }}
            >
              CONCLUÍDAS
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 800,
                color: '#34D399',
              }}
            >
              {stats.byStatus.completed}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 24px',
              borderRadius: '20px',
              backgroundColor: '#111118',
              border: '1px solid rgba(245, 240, 230, 0.12)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#6E687A',
                letterSpacing: '0.1em',
                fontWeight: 700,
              }}
            >
              EPISÓDIOS
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 800,
                color: '#F5F0E6',
              }}
            >
              {stats.totalEpisodesWatched}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 24px',
              borderRadius: '20px',
              backgroundColor: 'rgba(246, 183, 60, 0.12)',
              border: '1px solid rgba(246, 183, 60, 0.35)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#F6B73C',
                letterSpacing: '0.1em',
                fontWeight: 700,
              }}
            >
              NOTA MÉDIA
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 800,
                color: '#F6B73C',
              }}
            >
              {stats.averageScore !== null
                ? `★ ${stats.averageScore.toFixed(2)}`
                : '—'}
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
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
            {hasAnyType ? (
              <>
                {movieFlex > 0 ? (
                  <div
                    style={{ flex: movieFlex, backgroundColor: '#FF5A45' }}
                  />
                ) : null}
                {tvFlex > 0 ? (
                  <div style={{ flex: tvFlex, backgroundColor: '#22D3EE' }} />
                ) : null}
                {animeFlex > 0 ? (
                  <div
                    style={{ flex: animeFlex, backgroundColor: '#D946EF' }}
                  />
                ) : null}
              </>
            ) : (
              <div style={{ flex: 1, backgroundColor: '#1F1F2E' }} />
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '15px',
              color: '#A7A1B2',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#FF5A45',
                  }}
                />
                <span>Filmes: {moviesCount}</span>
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
                <span>Séries: {tvCount}</span>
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
                <span>Anime: {animeCount}</span>
              </div>
            </div>

            <span style={{ color: '#F5F0E6', fontWeight: 700 }}>
              koma-list.vercel.app/u/{profile.username}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
