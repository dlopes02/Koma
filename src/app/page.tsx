import { Suspense } from 'react';
import {
  LandingFinalActions,
  LandingHeaderNav,
  LandingHeroActions,
  LandingView,
} from '@/components/home/landing-view';
import { getSessionFromHeaders } from '@/lib/auth';
import { getShowcaseMedia } from '@/lib/showcase/showcase-media';

async function ResolvedHeaderNav() {
  const session = await getSessionFromHeaders();
  return <LandingHeaderNav username={session?.user.username ?? null} />;
}

async function ResolvedHeroActions() {
  const session = await getSessionFromHeaders();
  return <LandingHeroActions username={session?.user.username ?? null} />;
}

async function ResolvedFinalActions() {
  const session = await getSessionFromHeaders();
  return <LandingFinalActions username={session?.user.username ?? null} />;
}

export default async function HomePage() {
  const showcaseMedia = await getShowcaseMedia();

  return (
    <LandingView
      showcaseMedia={showcaseMedia}
      headerNavSlot={
        <Suspense fallback={<LandingHeaderNav username={null} />}>
          <ResolvedHeaderNav />
        </Suspense>
      }
      heroCtaSlot={
        <Suspense fallback={<LandingHeroActions username={null} />}>
          <ResolvedHeroActions />
        </Suspense>
      }
      finalCtaSlot={
        <Suspense fallback={<LandingFinalActions username={null} />}>
          <ResolvedFinalActions />
        </Suspense>
      }
    />
  );
}
