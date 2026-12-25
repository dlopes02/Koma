'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { authClient } from '@/lib/auth-client';

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,30}$/;

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!USERNAME_PATTERN.test(trimmedUsername)) {
      setErrorMessage(
        'O username deve ter entre 3 e 30 caracteres e usar apenas letras, números, "_" ou "-".',
      );
      return;
    }

    if (password.length < 8) {
      setErrorMessage('A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.signUp.email({
        name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message || 'Não foi possível criar a conta.',
        );
        return;
      }

      router.push('/library');
      router.refresh();
    } catch {
      setErrorMessage('Não foi possível criar a conta. Tenta novamente.');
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
            Criar conta
          </h1>
          <p className="text-sm text-zinc-400">
            Configura o teu identificador público e começa a organizar a tua
            biblioteca.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="name"
              className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
            >
              Nome
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="O teu nome"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-amber-400/70 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="username"
              className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
            >
              Username público
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              minLength={3}
              maxLength={30}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="ex: david_koma"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-amber-400/70 focus:outline-none"
            />
            <p className="text-[11px] text-zinc-500">
              URL do teu perfil: <span className="font-mono">/u/{username.trim() || 'username'}</span> (3–30 caracteres)
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
            >
              Email (privado)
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
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo 8 caracteres"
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
            {isSubmitting ? 'A criar conta…' : 'Criar conta'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400">
          Já tens conta?{' '}
          <Link
            href="/login"
            className="font-medium text-amber-300 transition hover:text-amber-200"
          >
            Iniciar sessão
          </Link>
        </p>
      </div>
    </div>
  );
}
