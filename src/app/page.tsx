import { Suspense } from 'react';
import {
  LandingFinalActions,
  LandingHeaderNav,
  LandingHeroActions,
  LandingView,
} from '@/components/home/landing-view';
import { getSessionFromHeaders } from '@/lib/auth';
import {
  getHeroShowcasePool,
  getLandingSearchRecommendations,
  getShowcaseMedia,
} from '@/lib/showcase/showcase-media';

async function ResolvedHeaderNav() {
  const session = await getSessionFromHeaders();
  return (
    <LandingHeaderNav
      user={
        session
          ? {
              name: session.user.name,
              username: session.user.username,
              avatarUrl: session.user.avatarUrl,
            }
          : null
      }
    />
  );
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
  const [showcaseMedia, heroPool, searchRecommendations] = await Promise.all([
    getShowcaseMedia(),
    getHeroShowcasePool(),
    getLandingSearchRecommendations(),
  ]);

  return (
    <LandingView
      showcaseMedia={showcaseMedia}
      heroPool={heroPool}
      searchRecommendations={searchRecommendations}
      headerNavSlot={
        <Suspense fallback={<LandingHeaderNav user={null} />}>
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
