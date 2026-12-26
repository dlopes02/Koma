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

function OgBrandLockup({ gradientId }: { gradientId: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
      <svg
        width="46"
        height="46"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id={gradientId}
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
          fill={`url(#${gradientId})`}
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
            fontSize: '32px',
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
            fontSize: '32px',
            fontWeight: 800,
            letterSpacing: '-0.04em',
            color: '#DF5B72',
            lineHeight: 1,
          }}
        >
          MA
        </span>
        <svg
          width="13"
          height="13"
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
  );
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
          <OgBrandLockup gradientId="koma-og-profile-fallback" />

          <div
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: '1px solid rgba(64, 67, 78, 0.65)',
              backgroundColor: '#101014',
              color: '#B4B6C2',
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
              color: '#FFFFFA',
              lineHeight: 1.08,
            }}
          >
            Biblioteca visual unificada.
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#B4B6C2',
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
            backgroundColor: '#181920',
          }}
        >
          <div style={{ flex: 1, backgroundColor: '#DF5B72' }} />
          <div style={{ flex: 1, backgroundColor: '#63B3ED' }} />
          <div style={{ flex: 1, backgroundColor: '#C084FC' }} />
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
          backgroundColor: '#080705',
          backgroundImage:
            'radial-gradient(circle at 86% 16%, rgba(145, 47, 64, 0.30), transparent 52%), radial-gradient(circle at 12% 88%, rgba(112, 38, 50, 0.28), transparent 54%)',
          color: '#FFFFFA',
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
          <OgBrandLockup gradientId="koma-og-profile-fallback" />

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
              border: '2px solid rgba(145, 47, 64, 0.6)',
              backgroundColor: 'rgba(112, 38, 50, 0.35)',
              color: '#FFFFFA',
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
                color: '#FFFFFA',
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
                color: '#B4B6C2',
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
              backgroundColor: '#101014',
              border: '1px solid rgba(64, 67, 78, 0.6)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#7B7E8C',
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
                color: '#FFFFFA',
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
              backgroundColor: '#101014',
              border: '1px solid rgba(64, 67, 78, 0.6)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#7B7E8C',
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
              backgroundColor: '#101014',
              border: '1px solid rgba(64, 67, 78, 0.6)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#7B7E8C',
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
                color: '#FFFFFA',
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
              backgroundColor: 'rgba(234, 179, 75, 0.14)',
              border: '1px solid rgba(234, 179, 75, 0.42)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                color: '#EAB34B',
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
                color: '#EAB34B',
              }}
            >
              {stats.averageScore !== null
                ? `★ ${stats.averageScore.toFixed(1)}`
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
              backgroundColor: '#181920',
            }}
          >
            {hasAnyType ? (
              <>
                {movieFlex > 0 ? (
                  <div
                    style={{ flex: movieFlex, backgroundColor: '#DF5B72' }}
                  />
                ) : null}
                {tvFlex > 0 ? (
                  <div style={{ flex: tvFlex, backgroundColor: '#63B3ED' }} />
                ) : null}
                {animeFlex > 0 ? (
                  <div
                    style={{ flex: animeFlex, backgroundColor: '#C084FC' }}
                  />
                ) : null}
              </>
            ) : (
              <div style={{ flex: 1, backgroundColor: '#40434E' }} />
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '15px',
              color: '#B4B6C2',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '999px',
                    backgroundColor: '#DF5B72',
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
                    backgroundColor: '#63B3ED',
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
                    backgroundColor: '#C084FC',
                  }}
                />
                <span>Anime: {animeCount}</span>
              </div>
            </div>

            <span style={{ color: '#FFFFFA', fontWeight: 700 }}>
              koma-list.vercel.app/u/{profile.username}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
