import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import { getSessionFromHeaders } from '@/lib/auth';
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
        <div className="h-80 w-full max-w-md animate-pulse rounded-3xl border border-line bg-surface" />
      </div>
    </div>
  );
}

async function GuestOnlyForgotPassword({
  showcaseMedia,
}: {
  showcaseMedia: ShowcaseMediaMap;
}) {
  const session = await getSessionFromHeaders();
  if (session) {
    redirect('/library');
  }
  return <ForgotPasswordForm showcaseMedia={showcaseMedia} />;
}

export default async function ForgotPasswordPage() {
  const showcaseMedia = await getShowcaseMedia();

  return (
    <Suspense fallback={<AuthSplitSkeleton />}>
      <GuestOnlyForgotPassword showcaseMedia={showcaseMedia} />
    </Suspense>
  );
}
