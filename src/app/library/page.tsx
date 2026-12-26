import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LibraryWorkspace } from '@/components/library/library-workspace';
import { getSessionFromHeaders, userHasCredentialPassword } from '@/lib/auth';
import { listUserEntries } from '@/lib/entries/entries.service';
import { getSpotlightRecommendations } from '@/lib/showcase/showcase-media';
import { getUserProfileStats } from '@/lib/users/profile.service';
import type { EntryStatus, MediaType } from '@/types/media';

function LibraryLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-canvas text-ink">
      <div className="flex h-14 items-center justify-between gap-4 border-b border-line bg-canvas/85 px-4 sm:px-6 lg:h-16 lg:px-8">
        <div className="velvet-shimmer h-7 w-28 rounded-lg" />
        <div className="velvet-shimmer hidden h-11 w-full max-w-xl rounded-full lg:block" />
        <div className="velvet-shimmer h-9 w-24 rounded-xl" />
      </div>
      <div className="mx-auto flex w-full max-w-[1920px] flex-1">
        <aside className="hidden w-[256px] shrink-0 space-y-5 border-r border-line px-4 py-5 lg:block">
          <div className="velvet-shimmer h-28 rounded-2xl border border-line" />
          <div className="velvet-shimmer h-52 rounded-2xl border border-line" />
          <div className="velvet-shimmer h-40 rounded-2xl border border-line" />
        </aside>

        <div className="min-w-0 flex-1 space-y-4 px-4 pt-4 sm:px-6 lg:space-y-5 lg:px-8 lg:pt-6">
          <div className="velvet-shimmer h-11 rounded-full border border-line lg:hidden" />
          <div className="velvet-shimmer h-14 rounded-2xl border border-line" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <div className="velvet-shimmer aspect-[2/3] rounded-2xl border border-line" />
                <div className="velvet-shimmer h-3.5 w-4/5 rounded-md" />
                <div className="velvet-shimmer h-3 w-3/5 rounded-md" />
              </div>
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

  const [initialData, stats, hasPassword, recommendations] = await Promise.all([
    listUserEntries(session.user.id, {
      sort: 'updated_at',
      order: 'desc',
      limit: 60,
    }),
    getUserProfileStats(session.user.id),
    userHasCredentialPassword(session.user.id),
    getSpotlightRecommendations(),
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
      recommendations={recommendations}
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
