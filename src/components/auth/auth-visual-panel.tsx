'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';

interface AuthVisualPanelProps {
  previewHandle?: string;
}

export function AuthVisualPanel({ previewHandle }: AuthVisualPanelProps) {
  const { t } = useI18n();
  const normalizedHandle = previewHandle?.trim() || 'editorial';

  return (
    <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-[#080705] p-10 text-[#FFFFFA] lg:col-span-6 lg:flex xl:col-span-7 xl:p-14">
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
          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-[#40434E]/60 bg-gradient-to-br from-[#1A0A0B] via-[#702632] to-[#B57C14] p-3 shadow-2xl">
            <span className="inline-flex h-6 items-center rounded-md border border-[#DF5B72]/40 bg-black/75 px-2 font-mono text-[10px] font-semibold leading-none text-[#FFFFFA] backdrop-blur-md">
              {t.auth.posters.firstTag}
            </span>
            <div className="absolute inset-x-3 bottom-3">
              <p className="font-display text-sm font-bold text-[#FFFFFA]">
                Dune: Part Two
              </p>
              <div className="mt-1.5 h-1 w-full rounded-full bg-[#34D399]" />
            </div>
          </div>

          <div className="relative -translate-y-3 aspect-[2/3] overflow-hidden rounded-2xl border border-[#40434E]/60 bg-gradient-to-br from-[#0A131E] via-[#1B3A57] to-[#40434E] p-3 shadow-2xl">
            <span className="inline-flex h-6 items-center rounded-md border border-[#63B3ED]/40 bg-black/75 px-2 font-mono text-[10px] font-semibold leading-none text-[#FFFFFA] backdrop-blur-md">
              {t.auth.posters.secondTag}
            </span>
            <div className="absolute inset-x-3 bottom-3">
              <p className="font-display text-sm font-bold text-[#FFFFFA]">
                Severance
              </p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/25">
                <div className="h-full w-4/5 rounded-full bg-[#60A5FA]" />
              </div>
            </div>
          </div>

          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-[#40434E]/60 bg-gradient-to-br from-[#180E25] via-[#3F1F5C] to-[#702632] p-3 shadow-2xl">
            <span className="inline-flex h-6 items-center rounded-md border border-[#EAB34B]/45 bg-black/75 px-2 font-mono text-[10px] font-semibold leading-none text-[#EAB34B] backdrop-blur-md">
              {t.auth.posters.thirdTag}
            </span>
            <div className="absolute inset-x-3 bottom-3">
              <p className="font-display text-sm font-bold text-[#FFFFFA]">
                Frieren
              </p>
              <div className="mt-1.5 h-1 w-full rounded-full bg-[#34D399]" />
            </div>
          </div>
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
