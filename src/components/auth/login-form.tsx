'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { authClient } from '@/lib/auth-client';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message || 'Email ou palavra-passe inválidos.',
        );
        return;
      }

      router.push('/library');
      router.refresh();
    } catch {
      setErrorMessage('Não foi possível iniciar sessão. Tenta novamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-zinc-800/80 bg-zinc-900/55 p-6 shadow-2xl shadow-black/50 sm:p-8">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-100 transition hover:text-amber-200"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-amber-400/30 bg-amber-400/10 font-mono text-xs font-bold text-amber-300">
              K
            </span>
            <span>Koma</span>
          </Link>
          <h1 className="pt-1 text-2xl font-semibold tracking-tight text-zinc-50">
            Iniciar sessão
          </h1>
          <p className="text-sm text-zinc-400">
            Entra para aceder à tua biblioteca de filmes, séries e anime.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nome@exemplo.pt"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-amber-400/70 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
            >
              Palavra-passe
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-amber-400/70 focus:outline-none"
            />
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {errorMessage}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'A entrar…' : 'Entrar'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          Ainda não tens conta?{' '}
          <Link
            href="/register"
            className="font-medium text-amber-300 transition hover:text-amber-200"
          >
            Criar conta
          </Link>
        </p>
      </div>
    </div>
  );
}
