import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LibraryWorkspace } from '@/components/library/library-workspace';
import { getSessionFromHeaders } from '@/lib/auth';
import { listUserEntries } from '@/lib/entries/entries.service';

function LibraryLoadingFallback() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <div className="border-b border-zinc-800/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="h-6 w-24 animate-pulse rounded-lg bg-zinc-900" />
          <div className="h-8 w-36 animate-pulse rounded-xl bg-zinc-900" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="h-20 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50" />
        <div className="h-14 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50"
            />
          ))}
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

  const initialData = await listUserEntries(session.user.id, {
    sort: 'updated_at',
    order: 'desc',
    limit: 60,
  });

  return (
    <LibraryWorkspace
      user={{
        name: session.user.name,
        username: session.user.username,
      }}
      initialEntries={initialData.items}
      initialNextCursor={initialData.nextCursor}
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
