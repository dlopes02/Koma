# Koma

**Koma** é uma aplicação web *full-stack* para acompanhamento visual unificado de **filmes**, **séries de TV** e **anime** numa única biblioteca editorial — combinando pesquisa paralela em **TMDB** e **AniList**, atualizações otimistas serializadas, *virtual scrolling* e perfis públicos partilháveis com estatísticas agregadas em SQL e imagens OpenGraph dinâmicas.

---

## Funcionalidades Principais

- **Catálogo Unificado (TMDB + AniList):** Pesquisa simultânea em REST (TMDB) e GraphQL (AniList) executada exclusivamente no servidor, com normalização num contrato único (`UnifiedMediaItem`) e deduplicação automática.
- **Cache Relacional Seletiva (`media_items`):** Persistência em PostgreSQL apenas das obras adicionadas pelos utilizadores, com hidratação automática de `totalEpisodes` em séries TMDB e chave composta `(source, external_id, type)`.
- **Tracking Instantâneo e Sem Race Conditions:** Fila sequencial de mutações otimistas por entrada (`PATCH /api/entries/[id]`) apoiada no último estado confirmado pelo servidor, com transição automática para `completed` ao atingir o último episódio e rollback seguro em caso de falha.
- **Modal de Detalhe, Notas e Reviews:** Edição acessível de estado, progresso por episódio, classificação `1–10` e críticas/apontamentos até 2000 caracteres.
- **Virtual Scrolling + Paginação Determinística por Cursor:** Grelha responsiva virtualizada (`@tanstack/react-virtual` + `ResizeObserver`) acoplada a cursores compostos estáveis em PostgreSQL.
- **Perfis Públicos (`/u/[username]`) & OpenGraph Dinâmico:** Página pública *read-only* com KPIs calculados diretamente em SQL, barras de distribuição por formato e estado, histograma de notas `1–10` e cartão `1200x630` gerado via `next/og` (`/u/[username]/opengraph-image`), com privacidade estrita (zero exposição de email ou dados de sessão).

---

## Stack Tecnológica

| Camada | Tecnologia |
| --- | --- |
| **Framework** | Next.js `16.5` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3` |
| **Linguagem & Validação** | TypeScript (`strict: true`), Zod `v4` |
| **Estilização & UI** | Tailwind CSS `4`, `@tanstack/react-virtual`, `next/og` (`ImageResponse`) |
| **Base de Dados & ORM** | PostgreSQL (compatível com Neon / Supabase), Drizzle ORM + `drizzle-kit`, `postgres.js` |
| **Autenticação** | Better Auth (email/password + `username` único *case-insensitive*) |
| **Testes** | Vitest (testes unitários determinísticos de adaptadores, validações, serviços e rotas) |

---

## Arquitetura e Decisões Técnicas

1. **Adapter Pattern Backend-Only (`src/lib/adapters/`):** As chaves do TMDB nunca saem do servidor. `searchUnifiedMedia` executa `Promise.allSettled` com degradação graciosa se um dos fornecedores externos falhar.
2. **Next.js 16 Cache Components & Partial Prerendering:** Nenhuma rota usa `dynamic = 'force-dynamic'`. Todo o acesso a dados de *request* (`headers()`, sessão e parâmetros dinâmicos) é isolado dentro de limites `<Suspense>`, permitindo pré-renderizar *shells* estáticos imediatos.
3. **Agregações 100% em PostgreSQL (`src/lib/users/profile.service.ts`):** Os indicadores do perfil público (`COUNT`, `SUM(progress)`, `ROUND(AVG(score), 2)`, distribuições por `status`, `type` e `score`) são calculados em 4 queries SQL paralelas via Drizzle, sem carregar coleções inteiras em memória Node.js.
4. **Segurança Anti-IDOR & Privacidade:** Todas as mutações de `/api/entries/[id]` filtram simultaneamente por `and(eq(id, entryId), eq(userId, session.user.id))`, e o perfil público projeta estritamente `{ id, name, username, avatarUrl, createdAt }` sobre o índice funcional `lower(username)`.

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/[...all]/      # Better Auth handlers
│   │   ├── entries/            # GET/POST /api/entries & PATCH/DELETE /api/entries/[id]
│   │   ├── search/             # GET /api/search (TMDB + AniList)
│   │   └── users/[username]/   # GET /api/users/[username] (perfil público + cache HTTP)
│   ├── library/                # Workspace autenticado
│   ├── login/ & register/      # Autenticação com redirect automático se autenticado
│   └── u/[username]/           # Página pública, not-found.tsx & opengraph-image.tsx
├── components/
│   ├── auth/                   # Formulários de login e registo
│   ├── library/                # Workspace, pesquisa, cartões e modal de detalhe/review
│   ├── profile/                # Header público, painel de estatísticas SQL e biblioteca pública
│   └── shared/                 # VirtualizedMediaGrid (@tanstack/react-virtual)
├── db/                         # Cliente postgres.js pooled, schema Drizzle e migrações SQL
├── lib/                        # Adaptadores, serviços de domínio, autenticação e schemas Zod v4
└── types/                      # Contratos TypeScript partilhados (DTOs e erros de API)
```

---

## Variáveis de Ambiente

Copia `.env.example` para `.env` e preenche os valores:

```dotenv
# String de ligação PostgreSQL (local, Neon ou Supabase)
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

# Credenciais TMDB (define pelo menos uma: Read Access Token v4 recomendado ou API Key v3)
TMDB_READ_ACCESS_TOKEN=""
TMDB_API_KEY=""

# URL base da aplicação (usado em metadados OpenGraph e Better Auth)
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Segredo criptográfico Better Auth (mín. 32 caracteres aleatórios)
BETTER_AUTH_SECRET="change-me-to-a-long-random-secret"
BETTER_AUTH_URL="http://localhost:3000"
```

> A API GraphQL do **AniList** é pública para consultas de catálogo e não requer chave de API.

---

## Setup Local Passo a Passo

1. **Instalar dependências:**

   ```bash
   npm install
   ```

2. **Configurar variáveis de ambiente:**

   ```bash
   cp .env.example .env
   ```

3. **Aplicar migrações PostgreSQL com Drizzle:**

   ```bash
   npm run db:migrate
   ```

4. **Iniciar servidor de desenvolvimento:**

   ```bash
   npm run dev
   ```

   Abre `http://localhost:3000` no navegador.

---

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Next.js (Turbopack) |
| `npm run build` | Compila a aplicação para produção com validação de tipos e Cache Components |
| `npm run start` | Inicia o servidor de produção |
| `npm run lint` | Executa o ESLint sobre o projeto |
| `npm test` | Executa a suite de testes unitários com Vitest |
| `npx tsc --noEmit` | Verificação estrita de tipos TypeScript |
| `npm run db:generate` | Gera novas migrações SQL a partir de `src/db/schema.ts` |
| `npm run db:migrate` | Aplica as migrações pendentes na base de dados PostgreSQL |
| `npm run db:studio` | Abre o Drizzle Studio para inspeção visual da base de dados |
