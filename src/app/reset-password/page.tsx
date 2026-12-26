import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { getShowcaseMedia } from '@/lib/showcase/showcase-media';

function AuthSplitSkeleton() {
  return (
    <div className="grid min-h-screen w-full flex-1 bg-canvas lg:grid-cols-12">
      <div className="hidden border-r border-line bg-surface p-12 lg:col-span-6 lg:block xl:col-span-7">
        <div className="velvet-shimmer h-full rounded-3xl" />
      </div>
      <div className="flex items-center justify-center px-4 py-12 lg:col-span-6 xl:col-span-5">
        <div className="velvet-shimmer h-96 w-full max-w-md rounded-3xl border border-line" />
      </div>
    </div>
  );
}

export default async function ResetPasswordPage() {
  const showcaseMedia = await getShowcaseMedia();

  return (
    <Suspense fallback={<AuthSplitSkeleton />}>
      <ResetPasswordForm showcaseMedia={showcaseMedia} />
    </Suspense>
  );
}
