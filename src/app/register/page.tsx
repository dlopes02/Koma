import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { RegisterForm } from '@/components/auth/register-form';
import { getSessionFromHeaders } from '@/lib/auth';

function AuthCardSkeleton() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-4 py-12">
      <div className="h-[520px] w-full max-w-md animate-pulse rounded-3xl border border-zinc-800/60 bg-zinc-900/50" />
    </div>
  );
}

async function GuestOnlyRegister() {
  const session = await getSessionFromHeaders();
  if (session) {
    redirect('/library');
  }
  return <RegisterForm />;
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <GuestOnlyRegister />
    </Suspense>
  );
}
