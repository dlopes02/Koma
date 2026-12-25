import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/login-form';
import { getSessionFromHeaders } from '@/lib/auth';

function AuthCardSkeleton() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-4 py-12">
      <div className="h-96 w-full max-w-md animate-pulse rounded-3xl border border-zinc-800/60 bg-zinc-900/50" />
    </div>
  );
}

async function GuestOnlyLogin() {
  const session = await getSessionFromHeaders();
  if (session) {
    redirect('/library');
  }
  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <GuestOnlyLogin />
    </Suspense>
  );
}
