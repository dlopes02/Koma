'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import type {
  ShowcaseMediaId,
  ShowcaseMediaMap,
} from '@/lib/showcase/showcase-media';

interface AuthVisualPanelProps {
  previewHandle?: string;
  showcaseMedia?: ShowcaseMediaMap;
}

export function AuthVisualPanel({
  previewHandle,
  showcaseMedia,
}: AuthVisualPanelProps) {
  const { t } = useI18n();
  const normalizedHandle = previewHandle?.trim() || 'editorial';
  const [failedImages, setFailedImages] = useState<Set<string>>(
    () => new Set(),
  );

  const markImageFailed = (imageKey: ShowcaseMediaId) => {
    setFailedImages((prev) => {
      if (prev.has(imageKey)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(imageKey);
      return next;
    });
  };

  const posterCards: {
    id: ShowcaseMediaId;
    title: string;
    tag: string;
    tagClasses: string;
    gradientClasses: string;
    offsetClasses?: string;
    progressBar: 'completed' | 'watching';
  }[] = [
    {
      id: 'dune-2',
      title: 'Dune: Part Two',
      tag: t.auth.posters.firstTag,
      tagClasses: 'border-[#DF5B72]/40 text-[#FFFFFA]',
      gradientClasses: 'from-[#1A0A0B] via-[#702632] to-[#B57C14]',
      progressBar: 'completed',
    },
    {
      id: 'severance',
      title: 'Severance',
      tag: t.auth.posters.secondTag,
      tagClasses: 'border-[#63B3ED]/40 text-[#FFFFFA]',
      gradientClasses: 'from-[#0A131E] via-[#1B3A57] to-[#40434E]',
      offsetClasses: '-translate-y-3',
      progressBar: 'watching',
    },
    {
      id: 'frieren',
      title: 'Frieren',
      tag: t.auth.posters.thirdTag,
      tagClasses: 'border-[#EAB34B]/45 text-[#EAB34B]',
      gradientClasses: 'from-[#180E25] via-[#3F1F5C] to-[#702632]',
      progressBar: 'completed',
    },
  ];

  return (
    <div className="relative hidden min-w-0 flex-col justify-between overflow-hidden border-r border-line bg-[#080705] p-10 text-[#FFFFFA] lg:col-span-6 lg:flex xl:col-span-7 xl:p-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(680px circle at 16% 18%, rgba(112, 38, 50, 0.45), transparent 62%), radial-gradient(620px circle at 84% 82%, rgba(145, 47, 64, 0.34), transparent 64%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(64, 67, 78, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(64, 67, 78, 0.18) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative flex items-center justify-between">
        <Link
          href="/"
          aria-label="Koma"
          className="group inline-flex items-center"
        >
          <KomaLogo variant="full" size="lg" showTagline surface="dark" />
        </Link>

        <span className="inline-flex h-7 items-center rounded-full border border-[#40434E]/80 bg-[#101014]/80 px-3 font-mono text-[11px] font-semibold tracking-widest text-[#DF5B72]">
          {t.auth.panelEyebrow}
        </span>
      </div>

      <div className="relative my-auto space-y-9 py-10">
        <div className="max-w-xl space-y-4">
          <h2 className="font-display text-4xl font-extrabold tracking-tight text-[#FFFFFA] xl:text-5xl xl:leading-[1.04]">
            {t.auth.panelTitleBefore}{' '}
            <span className="text-[#DF5B72]">{t.auth.panelTitleAccent}</span>
            {t.auth.panelTitleAfter}
          </h2>
          <p className="text-sm leading-relaxed text-[#B4B6C2] xl:text-base">
            {t.auth.panelDescription}
          </p>
        </div>

        <div className="grid max-w-xl grid-cols-3 gap-4">
          {posterCards.map((card) => {
            const posterUrl = showcaseMedia?.[card.id]?.posterUrl ?? null;
            const showRealPoster =
              Boolean(posterUrl) && !failedImages.has(card.id);

            return (
              <div
                key={card.id}
                className={`relative aspect-[2/3] overflow-hidden rounded-2xl border border-[#40434E]/60 bg-gradient-to-br p-3 shadow-2xl ${card.gradientClasses} ${card.offsetClasses ?? ''}`}
              >
                {showRealPoster && posterUrl ? (
                  <Image
                    src={posterUrl}
                    alt={card.title}
                    fill
                    sizes="180px"
                    className="object-cover"
                    onError={() => markImageFailed(card.id)}
                  />
                ) : null}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/45 to-transparent"
                />

                <span
                  className={`relative z-10 inline-flex h-6 items-center rounded-md border bg-black/75 px-2 font-mono text-[10px] font-semibold leading-none backdrop-blur-md ${card.tagClasses}`}
                >
                  {card.tag}
                </span>

                <div className="absolute inset-x-3 bottom-3 z-10">
                  <p className="truncate font-display text-sm font-bold text-[#FFFFFA] drop-shadow-xs">
                    {card.title}
                  </p>
                  {card.progressBar === 'completed' ? (
                    <div className="mt-1.5 h-1 w-full rounded-full bg-[#34D399]" />
                  ) : (
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/25">
                      <div className="h-full w-4/5 rounded-full bg-[#60A5FA]" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative flex items-center justify-between gap-4 rounded-2xl border border-[#40434E]/65 bg-[#101014]/85 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#7B7E8C]">
            {t.auth.previewLabel}
          </p>
          <p className="truncate font-mono text-sm font-bold text-[#FFFFFA]">
            koma-list.vercel.app/u/{normalizedHandle}
          </p>
        </div>
        <span className="inline-flex h-7 shrink-0 items-center rounded-xl border border-[#EAB34B]/40 bg-[#EAB34B]/15 px-3 font-mono text-xs font-semibold leading-none text-[#EAB34B]">
          {t.auth.previewStats}
        </span>
      </div>
    </div>
  );
}
