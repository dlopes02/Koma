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
          backgroundColor: '#09090b',
          color: '#f4f4f5',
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
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: 'rgba(251, 191, 36, 0.14)',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                color: '#fcd34d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              K
            </div>
            <span
              style={{
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              Koma
            </span>
          </div>

          <div
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: '1px solid #27272a',
              backgroundColor: '#18181b',
              color: '#a1a1aa',
              fontSize: '14px',
              letterSpacing: '0.08em',
              fontWeight: 600,
            }}
          >
            FILMES · SÉRIES · ANIME
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              fontSize: '56px',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: '#fafafa',
              lineHeight: 1.1,
            }}
          >
            Biblioteca visual unificada.
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#a1a1aa',
            }}
          >
            Acompanha filmes, séries e anime num único espaço editorial.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            height: '8px',
            width: '100%',
            borderRadius: '999px',
            overflow: 'hidden',
            backgroundColor: '#18181b',
          }}
        >
          <div style={{ flex: 1, backgroundColor: '#fbbf24' }} />
          <div style={{ flex: 1, backgroundColor: '#38bdf8' }} />
          <div style={{ flex: 1, backgroundColor: '#a78bfa' }} />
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
          backgroundColor: '#09090b',
          color: '#f4f4f5',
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
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: 'rgba(251, 191, 36, 0.14)',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                color: '#fcd34d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              K
            </div>
            <span
              style={{
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#fafafa',
              }}
            >
              Koma
            </span>
          </div>

          <div
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(251, 191, 36, 0.3)',
              backgroundColor: 'rgba(24, 24, 27, 0.9)',
              color: '#fcd34d',
              fontSize: '13px',
              letterSpacing: '0.12em',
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
              border: '1px solid rgba(251, 191, 36, 0.35)',
              backgroundColor: '#18181b',
              color: '#fde68a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              fontWeight: 700,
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
                fontSize: '48px',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: '#fafafa',
                lineHeight: 1.1,
              }}
            >
              {profile.name.length > 28
                ? `${profile.name.slice(0, 28)}…`
                : profile.name}
            </div>
            <div
              style={{
                fontSize: '24px',
                color: '#a1a1aa',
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
              backgroundColor: '#121215',
              border: '1px solid #27272a',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#71717a',
                letterSpacing: '0.08em',
                fontWeight: 600,
              }}
            >
              OBRAS
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 700,
                color: '#fafafa',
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
              backgroundColor: '#121215',
              border: '1px solid #27272a',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#71717a',
                letterSpacing: '0.08em',
                fontWeight: 600,
              }}
            >
              CONCLUÍDAS
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 700,
                color: '#6ee7b7',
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
              backgroundColor: '#121215',
              border: '1px solid #27272a',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#71717a',
                letterSpacing: '0.08em',
                fontWeight: 600,
              }}
            >
              EPISÓDIOS
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 700,
                color: '#fafafa',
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
              backgroundColor: 'rgba(251, 191, 36, 0.08)',
              border: '1px solid rgba(251, 191, 36, 0.3)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#fcd34d',
                letterSpacing: '0.08em',
                fontWeight: 600,
              }}
            >
              NOTA MÉDIA
            </span>
            <span
              style={{
                marginTop: '8px',
                fontSize: '38px',
                fontWeight: 700,
                color: '#fcd34d',
              }}
            >
              {stats.averageScore !== null
                ? `${stats.averageScore.toFixed(2)}/10`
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
              backgroundColor: '#18181b',
            }}
          >
            {hasAnyType ? (
              <>
                {movieFlex > 0 ? (
                  <div
                    style={{ flex: movieFlex, backgroundColor: '#fbbf24' }}
                  />
                ) : null}
                {tvFlex > 0 ? (
                  <div style={{ flex: tvFlex, backgroundColor: '#38bdf8' }} />
                ) : null}
                {animeFlex > 0 ? (
                  <div
                    style={{ flex: animeFlex, backgroundColor: '#a78bfa' }}
                  />
                ) : null}
              </>
            ) : (
              <div style={{ flex: 1, backgroundColor: '#27272a' }} />
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '15px',
              color: '#a1a1aa',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#fbbf24',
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
                    backgroundColor: '#38bdf8',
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
                    backgroundColor: '#a78bfa',
                  }}
                />
                <span>Anime: {animeCount}</span>
              </div>
            </div>

            <span style={{ color: '#71717a' }}>koma · /u/{profile.username}</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
