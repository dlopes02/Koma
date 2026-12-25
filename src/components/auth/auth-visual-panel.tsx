'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';

interface AuthVisualPanelProps {
  previewHandle?: string;
}

export function AuthVisualPanel({ previewHandle }: AuthVisualPanelProps) {
  const { t } = useI18n();
  const normalizedHandle = previewHandle?.trim() || 'editorial';

  return (
    <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 lg:col-span-6 lg:flex xl:col-span-7 xl:p-14">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-80" />

      <div className="relative flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-ink"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent font-display text-sm font-extrabold text-accent-ink shadow-xs">
            K
          </span>
          <span>Koma</span>
        </Link>

        <span className="rounded-full border border-line-strong bg-canvas/75 px-3 py-1 font-mono text-[11px] font-semibold tracking-widest text-accent">
          {t.auth.panelEyebrow}
        </span>
      </div>

      <div className="relative my-auto space-y-8 py-10">
        <div className="max-w-xl space-y-4">
          <h2 className="font-display text-4xl font-extrabold tracking-tight text-ink xl:text-5xl xl:leading-[1.04]">
            {t.auth.panelTitleBefore}{' '}
            <span className="text-accent">{t.auth.panelTitleAccent}</span>
            {t.auth.panelTitleAfter}
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary xl:text-base">
            {t.auth.panelDescription}
          </p>
        </div>

        <div className="grid max-w-xl grid-cols-3 gap-4">
          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#2B0E0A] via-[#8D281B] to-[#E58E26] p-3 shadow-xl">
            <span className="inline-flex rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F5F0E6] backdrop-blur-md">
              {t.auth.posters.firstTag}
            </span>
            <div className="absolute inset-x-3 bottom-3">
              <p className="font-display text-sm font-bold text-[#F5F0E6]">
                Dune: Part Two
              </p>
              <div className="mt-1.5 h-1 w-full rounded-full bg-[#34D399]" />
            </div>
          </div>

          <div className="relative -translate-y-3 aspect-[2/3] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#071A2B] via-[#0C4E78] to-[#22D3EE] p-3 shadow-xl">
            <span className="inline-flex rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F5F0E6] backdrop-blur-md">
              {t.auth.posters.secondTag}
            </span>
            <div className="absolute inset-x-3 bottom-3">
              <p className="font-display text-sm font-bold text-[#F5F0E6]">
                Severance
              </p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/25">
                <div className="h-full w-4/5 rounded-full bg-[#60A5FA]" />
              </div>
            </div>
          </div>

          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#1C0C30] via-[#5E1F8E] to-[#E879F9] p-3 shadow-xl">
            <span className="inline-flex rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F6B73C] backdrop-blur-md">
              {t.auth.posters.thirdTag}
            </span>
            <div className="absolute inset-x-3 bottom-3">
              <p className="font-display text-sm font-bold text-[#F5F0E6]">
                Frieren
              </p>
              <div className="mt-1.5 h-1 w-full rounded-full bg-[#34D399]" />
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-between gap-4 rounded-2xl border border-line-strong bg-canvas/85 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-ink-muted">
            {t.auth.previewLabel}
          </p>
          <p className="truncate font-mono text-sm font-bold text-ink">
            koma-list.vercel.app/u/{normalizedHandle}
          </p>
        </div>
        <span className="shrink-0 rounded-xl border border-gold/35 bg-gold-soft px-3 py-1 font-mono text-xs font-semibold text-gold">
          {t.auth.previewStats}
        </span>
      </div>
    </div>
  );
}
