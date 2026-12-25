import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-zinc-50"
          >
            Koma
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-zinc-300 transition hover:bg-zinc-900 hover:text-zinc-50"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-zinc-100 px-3.5 py-1.5 font-medium text-zinc-950 transition hover:bg-zinc-200"
            >
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex flex-1 w-full max-w-5xl flex-col items-start justify-center gap-8 px-6 py-20">
        <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-xs font-medium text-zinc-400">
          Filmes · Séries · Anime
        </div>

        <div className="max-w-2xl space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
            A tua biblioteca visual unificada.
          </h1>
          <p className="text-base leading-relaxed text-zinc-400 sm:text-lg">
            Pesquisa obras do TMDB e AniList num só lugar, acompanha o progresso
            de episódios com atualizações instantâneas e mantém o teu histórico
            sempre organizado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/library"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-indigo-500 px-5 text-sm font-medium text-white transition hover:bg-indigo-400"
          >
            Abrir Biblioteca
          </Link>
          <Link
            href="/register"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 px-5 text-sm font-medium text-zinc-100 transition hover:border-zinc-700 hover:bg-zinc-800"
          >
            Registar conta
          </Link>
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center rounded-lg px-4 text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          >
            Já tenho conta
          </Link>
        </div>
      </main>
    </div>
  );
}
