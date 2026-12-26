import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LibraryWorkspace } from '@/components/library/library-workspace';
import { getSessionFromHeaders, userHasCredentialPassword } from '@/lib/auth';
import { listUserEntries } from '@/lib/entries/entries.service';
import { getUserProfileStats } from '@/lib/users/profile.service';
import type { EntryStatus, MediaType } from '@/types/media';

function LibraryLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-canvas text-ink">
      <div className="h-14 border-b border-line bg-canvas/85 lg:h-16" />
      <div className="mx-auto flex w-full max-w-[1920px] flex-1">
        <aside className="hidden w-[228px] shrink-0 space-y-5 border-r border-line px-3.5 py-5 lg:block">
          <div className="h-28 animate-pulse rounded-xl border border-line bg-surface" />
          <div className="h-52 animate-pulse rounded-xl border border-line bg-surface" />
          <div className="h-40 animate-pulse rounded-xl border border-line bg-surface" />
        </aside>

        <div className="min-w-0 flex-1 space-y-5 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
          <div className="h-16 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-12 animate-pulse rounded-xl border border-line bg-surface" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] animate-pulse rounded-xl border border-line bg-surface"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

async function AuthenticatedLibrary() {
  const session = await getSessionFromHeaders();
  if (!session) {
    redirect('/login');
  }

  const [initialData, stats, hasPassword] = await Promise.all([
    listUserEntries(session.user.id, {
      sort: 'updated_at',
      order: 'desc',
      limit: 60,
    }),
    getUserProfileStats(session.user.id),
    userHasCredentialPassword(session.user.id),
  ]);

  const initialStatusCounts: Record<'all' | EntryStatus, number> = {
    all: stats.totalEntries,
    watching: stats.byStatus.watching,
    completed: stats.byStatus.completed,
    planned: stats.byStatus.planned,
    dropped: stats.byStatus.dropped,
  };

  const initialTypeCounts: Record<MediaType, number> = {
    movie: stats.byType.movie,
    tv: stats.byType.tv,
    anime: stats.byType.anime,
  };

  return (
    <LibraryWorkspace
      user={{
        name: session.user.name,
        username: session.user.username,
        avatarUrl: session.user.avatarUrl,
        bio: session.user.bio,
      }}
      hasPassword={hasPassword}
      initialEntries={initialData.items}
      initialNextCursor={initialData.nextCursor}
      initialStatusCounts={initialStatusCounts}
      initialTypeCounts={initialTypeCounts}
      initialStatsSummary={{
        totalEpisodesWatched: stats.totalEpisodesWatched,
        averageScore: stats.averageScore,
        ratedCount: stats.ratedCount,
        scoreSum: stats.scoreSum,
      }}
    />
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<LibraryLoadingFallback />}>
      <AuthenticatedLibrary />
    </Suspense>
  );
}
