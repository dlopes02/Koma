import Link from 'next/link';
import { Suspense } from 'react';
import { getSessionFromHeaders } from '@/lib/auth';

const SHOWCASE_ENTRIES = [
  {
    title: 'Dune: Part Two',
    typeLabel: 'Filme',
    typeStyle: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    year: '2024',
    source: 'TMDB',
    progress: '1 / 1',
    pct: 100,
    score: '9',
    status: 'Concluído',
    barColor: 'bg-emerald-400',
  },
  {
    title: 'Severance',
    typeLabel: 'Série',
    typeStyle: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    year: '2022',
    source: 'TMDB',
    progress: '14 / 19',
    pct: 74,
    score: '9',
    status: 'A ver',
    barColor: 'bg-indigo-400',
  },
  {
    title: 'Sousou no Frieren',
    typeLabel: 'Anime',
    typeStyle: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
    year: '2023',
    source: 'ANILIST',
    progress: '28 / 28',
    pct: 100,
    score: '10',
    status: 'Concluído',
    barColor: 'bg-emerald-400',
  },
] as const;

const PILLARS = [
  {
    badge: '01 · Catálogo Unificado',
    title: 'TMDB + AniList numa única pesquisa',
    description:
      'Agregação paralela no servidor com deduplicação inteligente e cache relacional apenas das obras que realmente guardas.',
  },
  {
    badge: '02 · Tracking Instantâneo',
    title: 'Optimistic UI & Virtual Scrolling',
    description:
      'Incrementos +1 serializados sem race conditions, notas de 1 a 10, reviews completas e fluidez total em bibliotecas extensas.',
  },
  {
    badge: '03 · Identidade Partilhável',
    title: 'Perfis públicos & OpenGraph dinâmico',
    description:
      'Estatísticas agregadas diretamente em PostgreSQL em /u/username com cartão visual OG gerado automaticamente para partilha.',
  },
] as const;

async function HeaderNavigation() {
  const session = await getSessionFromHeaders();

  if (session) {
    return (
      <nav className="flex items-center gap-2.5 text-xs font-medium">
        <Link
          href={`/u/${session.user.username}`}
          className="rounded-xl px-3 py-2 text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100"
        >
          @{session.user.username}
        </Link>
        <Link
          href="/library"
          className="rounded-xl bg-zinc-100 px-3.5 py-2 font-semibold text-zinc-950 transition hover:bg-amber-200"
        >
          Abrir Biblioteca
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-2.5 text-xs font-medium">
      <Link
        href="/login"
        className="rounded-xl px-3 py-2 text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100"
      >
        Entrar
      </Link>
      <Link
        href="/register"
        className="rounded-xl bg-zinc-100 px-3.5 py-2 font-semibold text-zinc-950 transition hover:bg-amber-200"
      >
        Criar conta
      </Link>
    </nav>
  );
}

function HeaderNavigationFallback() {
  return (
    <div className="flex items-center gap-2.5 text-xs font-medium">
      <Link
        href="/login"
        className="rounded-xl px-3 py-2 text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-100"
      >
        Entrar
      </Link>
      <Link
        href="/register"
        className="rounded-xl bg-zinc-100 px-3.5 py-2 font-semibold text-zinc-950 transition hover:bg-amber-200"
      >
        Criar conta
      </Link>
    </div>
  );
}

async function HeroActions() {
  const session = await getSessionFromHeaders();

  if (session) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/library"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-zinc-100 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-amber-200"
        >
          Ir para a minha biblioteca
        </Link>
        <Link
          href={`/u/${session.user.username}`}
          className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
        >
          Ver perfil público (@{session.user.username})
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-zinc-100 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-amber-200"
      >
        Começar gratuitamente
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
      >
        Iniciar sessão
      </Link>
    </div>
  );
}

function HeroActionsFallback() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-zinc-100 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-amber-200"
      >
        Começar gratuitamente
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 px-5 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
      >
        Iniciar sessão
      </Link>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[460px] w-[780px] -translate-x-1/2 rounded-full bg-amber-500/5 blur-3xl" />

      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-zinc-50"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-amber-400/30 bg-amber-400/10 font-mono text-xs font-bold text-amber-300">
              K
            </span>
            <span>Koma</span>
          </Link>

          <Suspense fallback={<HeaderNavigationFallback />}>
            <HeaderNavigation />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-16 px-4 py-14 sm:px-6 sm:py-20">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3.5 py-1 text-xs font-medium text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>Filmes · Séries · Anime — num só arquivo</span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl lg:text-6xl lg:leading-[1.06]">
              O teu diário visual, sem fragmentação.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Substitui múltiplas listas dispersas por uma única biblioteca
              editorial. Pesquisa simultânea em TMDB e AniList, progresso
              instantâneo ao episódio e perfil público com estatísticas em tempo
              real.
            </p>

            <Suspense fallback={<HeroActionsFallback />}>
              <HeroActions />
            </Suspense>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-zinc-800/90 bg-gradient-to-b from-zinc-900/80 to-zinc-950 p-5 shadow-2xl shadow-black/60">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-zinc-200">
                    /u/editorial
                  </span>
                  <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                    ★ 9.3 média
                  </span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                  43 ep. vistos
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {SHOWCASE_ENTRIES.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-zinc-100">
                          {item.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${item.typeStyle}`}
                          >
                            {item.typeLabel}
                          </span>
                          <span className="font-mono tabular-nums">
                            {item.year}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            · {item.source}
                          </span>
                        </div>
                      </div>
                      <span className="rounded-md border border-amber-400/30 bg-zinc-950 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-amber-300">
                        ★ {item.score}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>{item.status}</span>
                        <span className="font-mono tabular-nums text-zinc-200">
                          {item.progress}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full ${item.barColor}`}
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between pt-1 text-[11px] text-zinc-500">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Filmes
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    Séries
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-violet-400" />
                    Anime
                  </span>
                </div>
                <span className="font-mono">SQL Stats · OG Ready</span>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 border-t border-zinc-800/80 pt-10 md:grid-cols-3">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.badge}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-900/45 p-5"
            >
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-300/90">
                {pillar.badge}
              </span>
              <h2 className="mt-2 text-base font-semibold text-zinc-100">
                {pillar.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                {pillar.description}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-zinc-900 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <span>Koma — Unified Media Tracking Studio</span>
          <span className="font-mono text-[11px]">
            Next.js 16 · Drizzle · PostgreSQL · TMDB & AniList
          </span>
        </div>
      </footer>
    </div>
  );
}
