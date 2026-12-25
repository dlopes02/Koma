import Link from 'next/link';

export default function PublicProfileNotFound() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80">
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
          <Link
            href="/library"
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
          >
            Ir para Biblioteca
          </Link>
        </div>
      </header>

      <main className="mx-auto flex flex-1 w-full max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-xs text-amber-300">
          404 · Perfil não encontrado
        </div>

        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
          Este perfil não existe no Koma.
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-zinc-400">
          Verifica se o <span className="font-mono text-zinc-300">@username</span>{' '}
          foi escrito corretamente ou regressa à página inicial para explorares
          a tua biblioteca.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-zinc-100 px-5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-200"
          >
            Voltar ao início
          </Link>
          <Link
            href="/register"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 px-5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
          >
            Criar conta Koma
          </Link>
        </div>
      </main>
    </div>
  );
}
