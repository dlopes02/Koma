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
          <div className="h-5 w-16 animate-pulse rounded bg-zinc-800" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-zinc-800" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="h-20 animate-pulse rounded-2xl bg-zinc-900/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-900/70" />
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-900/70" />
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-900/70" />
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
    limit: 100,
  });

  return (
    <LibraryWorkspace
      user={{
        name: session.user.name,
        username: session.user.username,
      }}
      initialEntries={initialData.items}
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
