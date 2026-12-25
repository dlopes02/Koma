import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ProfileStatsPanel } from '@/components/profile/profile-stats-panel';
import { PublicLibrarySection } from '@/components/profile/public-library-section';
import { PublicProfileHeader } from '@/components/profile/public-profile-header';
import { getSessionFromHeaders } from '@/lib/auth';
import {
  findPublicUserByUsername,
  getPublicUserProfile,
  getUserProfileStats,
  UserNotFoundError,
} from '@/lib/users/profile.service';
import { usernameParamSchema } from '@/lib/validation/users';

interface PublicProfilePageProps {
  params: Promise<{ username: string }>;
}

function formatProfileMetaDescription(params: {
  totalEntries: number;
  totalEpisodesWatched: number;
  averageScore: number | null;
}): string {
  const entriesPart = `${params.totalEntries} ${
    params.totalEntries === 1 ? 'obra acompanhada' : 'obras acompanhadas'
  }`;
  const episodesPart = `${params.totalEpisodesWatched} ${
    params.totalEpisodesWatched === 1 ? 'episódio' : 'episódios'
  }`;
  const scorePart =
    params.averageScore !== null
      ? ` · nota média ${params.averageScore.toFixed(1)}/10`
      : '';

  return `${entriesPart} · ${episodesPart}${scorePart} no Koma.`;
}

export async function generateMetadata({
  params,
}: PublicProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const parsedUsername = usernameParamSchema.safeParse(username);

  if (!parsedUsername.success) {
    return {
      title: 'Perfil não encontrado — Koma',
      description: 'Este perfil público não foi encontrado no Koma.',
    };
  }

  try {
    const profile = await findPublicUserByUsername(parsedUsername.data);
    if (!profile) {
      return {
        title: 'Perfil não encontrado — Koma',
        description: 'Este perfil público não foi encontrado no Koma.',
      };
    }

    const stats = await getUserProfileStats(profile.id);
    const title = `${profile.name} (@${profile.username}) — Koma`;
    const description = formatProfileMetaDescription(stats);

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: 'profile',
        username: profile.username,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
    };
  } catch {
    return {
      title: 'Perfil Público — Koma',
      description: 'Biblioteca visual unificada de filmes, séries e anime.',
    };
  }
}

function PublicProfileSkeleton() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <div className="border-b border-zinc-800/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-24 animate-pulse rounded-lg bg-zinc-900" />
          <div className="h-8 w-28 animate-pulse rounded-xl bg-zinc-900" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="h-36 animate-pulse rounded-3xl border border-zinc-800/60 bg-zinc-900/50" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50"
            />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-56 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50 lg:col-span-7" />
          <div className="h-56 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50 lg:col-span-5" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

async function PublicProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const parsedUsername = usernameParamSchema.safeParse(username);

  if (!parsedUsername.success) {
    notFound();
  }

  let data;
  let session;

  try {
    [data, session] = await Promise.all([
      getPublicUserProfile(parsedUsername.data, {
        sort: 'updated_at',
        order: 'desc',
        limit: 48,
      }),
      getSessionFromHeaders(),
    ]);
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      notFound();
    }
    throw error;
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-950 pb-16 text-zinc-100">
      <PublicProfileHeader
        profile={data.profile}
        viewerUsername={session?.user.username ?? null}
      />

      <main className="mx-auto mt-6 flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 sm:px-6">
        <ProfileStatsPanel stats={data.stats} />
        <PublicLibrarySection
          username={data.profile.username}
          stats={data.stats}
          initialEntries={data.entries.items}
          initialNextCursor={data.entries.nextCursor}
        />
      </main>
    </div>
  );
}

export default function PublicProfilePage({ params }: PublicProfilePageProps) {
  return (
    <Suspense fallback={<PublicProfileSkeleton />}>
      <PublicProfileContent params={params} />
    </Suspense>
  );
}
