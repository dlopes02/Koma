import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { RegisterForm } from '@/components/auth/register-form';
import { getSessionFromHeaders, isGoogleAuthConfigured } from '@/lib/auth';
import {
  getShowcaseMedia,
  type ShowcaseMediaMap,
} from '@/lib/showcase/showcase-media';

function AuthSplitSkeleton() {
  return (
    <div className="grid min-h-screen w-full flex-1 bg-canvas lg:grid-cols-12">
      <div className="hidden border-r border-line bg-surface p-12 lg:col-span-6 lg:block xl:col-span-7">
        <div className="h-full animate-pulse rounded-3xl bg-elevated/60" />
      </div>
      <div className="flex items-center justify-center px-4 py-12 lg:col-span-6 xl:col-span-5">
        <div className="h-[520px] w-full max-w-md animate-pulse rounded-3xl border border-line bg-surface" />
      </div>
    </div>
  );
}

async function GuestOnlyRegister({
  showcaseMedia,
  googleAuthEnabled,
}: {
  showcaseMedia: ShowcaseMediaMap;
  googleAuthEnabled: boolean;
}) {
  const session = await getSessionFromHeaders();
  if (session) {
    redirect('/library');
  }
  return (
    <RegisterForm
      showcaseMedia={showcaseMedia}
      googleAuthEnabled={googleAuthEnabled}
    />
  );
}

export default async function RegisterPage() {
  const showcaseMedia = await getShowcaseMedia();
  const googleAuthEnabled = isGoogleAuthConfigured();

  return (
    <Suspense fallback={<AuthSplitSkeleton />}>
      <GuestOnlyRegister
        showcaseMedia={showcaseMedia}
        googleAuthEnabled={googleAuthEnabled}
      />
    </Suspense>
  );
}
