# Koma

**Live Demo:** [https://koma-list.vercel.app/](https://koma-list.vercel.app/)

**Koma** é um estúdio web *full-stack* widescreen para acompanhamento visual unificado de **filmes**, **séries de TV** e **anime** numa única biblioteca editorial — combinando pesquisa paralela em **TMDB** e **AniList**, atualizações otimistas serializadas, *virtual scrolling* poster-first (2:3), temas **Dark & Light**, idioma instantâneo **PT / EN** e perfis públicos partilháveis com estatísticas agregadas em SQL e cartões OpenGraph dinâmicos.

---

## Funcionalidades Principais

- **Catálogo Unificado (TMDB + AniList):** Pesquisa simultânea em REST (TMDB) e GraphQL (AniList) executada exclusivamente no servidor, com normalização num contrato único (`UnifiedMediaItem`) e deduplicação automática.
- **Cache Relacional Seletiva (`media_items`):** Persistência em PostgreSQL apenas das obras adicionadas pelos utilizadores, com hidratação automática de `totalEpisodes` em séries TMDB e chave composta `(source, external_id, type)`.
- **Tracking Instantâneo e Sem Race Conditions:** Fila sequencial de mutações otimistas por entrada (`PATCH /api/entries/[id]`) apoiada no último estado confirmado pelo servidor, com transição automática para `completed` ao atingir o último episódio e rollback seguro em caso de falha.
- **Modal de Detalhe, Notas e Reviews:** Edição acessível de estado, progresso por episódio, classificação `1–10` e críticas/apontamentos até 2000 caracteres.
- **Temporadas de Séries de TV (TMDB):** No `EntryDetailModal`, o progresso de uma série TMDB é apresentado e editado por **temporada e episódio**, mantendo-se guardado como um único contador cumulativo (sem alterações ao esquema). Os dados vêm de `GET /api/media/tv-seasons/[externalId]` (validação Zod do ID numérico, *rate limit* por IP, cache `'use cache'` de dias e `Cache-Control` público longo); se o TMDB não responder, a rota devolve uma lista vazia com `no-store` e o modal mantém o controlo de episódios simples.
- **Identidade Visual "Velvet Cinema" & Marca Koma (apenas tema escuro):** Sistema de tokens semânticos CSS em Tailwind v4 com tema escuro *Velvet Cinema* (`#080705`, `#40434E`, carmesim/vinho `#912F40` / `#702632`, `#FFFFFA` e dourado `#EAB34B`), animações cinematográficas com `framer-motion`, logótipo SVG personalizado (`KomaLogo`), tipografia `Bricolage Grotesque` + `Geist` + `Geist Mono` e script anti-FOUC no `<head>`.
- **Vitrine Cinematográfica & Hero Rotativo de 5 Tendências (TMDB + AniList):** Serviço server-side `src/lib/showcase/showcase-media.ts` com `'use cache'`: `getShowcaseMedia()` (`cacheLife('days')`) carrega capas e *backdrops* oficiais da vitrine e do painel de autenticação, enquanto `getHeroShowcasePool()` (`cacheLife('hours')`) compõe um pool curado de filmes, séries e anime em tendência (TMDB + AniList, validação Zod e allowlist `image.tmdb.org` / `s4.anilist.co`), alimentando o Hero Stage rotativo de 5 destaques (rotação por lote ao recarregar, a cada 5 minutos ou manualmente via `↻`) com fallback automático para os SVGs/gradientes *Velvet Cinema*.
- **Interface Bilingue Instantânea (`PT | EN`):** Dicionários tipados estritos (`src/lib/i18n/`) com troca em tempo real em toda a aplicação mantendo URLs limpas (`/`, `/library`, `/u/[username]`) e paridade de chaves validada por testes unitários.
- **Estúdio Widescreen Poster-First, `<AccountMenu />` Global & Virtual Scrolling:** Workspace `/library` com barra lateral (*rail*) em desktop, barra de navegação inferior (*mobile bottom nav*) em ecrãs pequenos, menu global `<AccountMenu />` unificado em `/`, `/library` e `/u/[username]` (atalhos para Biblioteca, Perfil Público, cópia de link, Definições e Terminar Sessão), cartões *poster-first* limpos (2:3) e alternador de vista **Galeria (até 6 colunas)** e **Compacto (até 4 colunas)** via `@tanstack/react-virtual` + `ResizeObserver`.
- **Spotlight `⌘K` com Recomendações Rotativas, Filtragem & Nota Média em Tempo Real na `/library`:** Pesquisa global em modal Spotlight (`⌘K` / `Ctrl+K`) que, no estado vazio, apresenta lotes rotativos de 6 tendências em cache (`getSpotlightRecommendations()` sobre `getHeroShowcasePool()`) filtráveis por formato e com botão de atualização; contadores reais por estado, formato e nota média (`scoreSum` / `ratedCount`) calculados em PostgreSQL com atualização otimista instantânea e rollback seguro, atalho `/` para filtro local, pedidos canceláveis (`AbortController`) em `GET /api/entries` e paginação determinística por cursor.
- **Pesquisa Informativa na Landing Page:** Barra de pesquisa no menu da página inicial (`Ctrl+K` / `⌘K`), só de consulta e sem conta, para filmes, séries e anime: ano, duração, sinopse, géneros, nota, trailer (YouTube, carregado só ao reproduzir), elenco ou personagens com vozes e galeria de imagens. Não adiciona à biblioteca nem permite avaliar. Antes de escrever mostra 6 recomendados (filmes, séries e anime), de um conjunto de até 30 tendências, que mudam a cada reload.
- **Centro de Definições em 3 Abas (Perfil, Segurança & Portabilidade de Dados):**
  - **Perfil (`PATCH /api/profile`):** Edição de nome, URL de avatar (`http:`/`https:`, com `referrerPolicy="no-referrer"` para compatibilidade com avatares Google) e biografia curta (`bio` até 160 caracteres) com pré-visualização ao vivo e zero exposição de `email`.
  - **Segurança:** Alteração de palavra-passe (com revogação automática de outras sessões) e **Eliminação Definitiva de Conta** protegida por confirmação de palavra-passe — ou, em contas **Google-only** (sem palavra-passe local), cartão informativo dedicado e confirmação explícita por `@username`.
  - **Dados & Exportação (`GET /api/entries/export`):** Download direto em **JSON** e **CSV RFC 4180 (UTF-8 BOM)** com neutralização de *CSV Formula Injection* (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Ciclo Completo de Autenticação & Proteção de Produção:** Login/registo por email e palavra-passe e opção **Continuar com Google (OAuth)** opcional com geração automática de `username` único e *account linking* seguro para emails correspondentes; recuperação de palavra-passe (`/forgot-password` e `/reset-password`) com envio transacional HTML/plain-text via **Resend** (`fetch` nativo, opcional com fallback em dev), input com botão Mostrar/Ocultar e medidor de força de 4 segmentos, **Cloudflare Turnstile CAPTCHA** opcional (adaptativo Dark/Light e PT/EN), *sliding-window rate limiting* por rota/IP/utilizador (`429 TOO_MANY_REQUESTS`), *security headers* HTTP globais e *health check* (`GET /api/health`).
- **Perfis Públicos (`/u/[username]`) com Bio & Destaques Top 4:** Cabeçalho editorial com biografia, faixa curada **Destaques / Top Highlights** (top 4 obras com `score >= 8`), KPIs SQL, histograma `1–10`, guarda de concorrência em paginação (`AbortController`), favicon (`src/app/icon.tsx`), Apple Touch Icon (`src/app/apple-icon.tsx`), cartões OpenGraph `1200x630`, `robots.txt`, `sitemap.xml` e páginas legais bilingues (`/privacy` e `/terms`).

---

## Stack Tecnológica

| Camada | Tecnologia |
| --- | --- |
| **Framework** | Next.js `16.5` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3` |
| **Linguagem & Validação** | TypeScript (`strict: true`), Zod `v4` |
| **Estilização & UI** | Tailwind CSS `4` (Dark *Velvet Cinema*), `framer-motion`, `Bricolage Grotesque` + `Geist`, `@tanstack/react-virtual`, `next/og` (`ImageResponse`) |
| **Internacionalização** | Sistema `PT / EN` tipado estrito (`PreferencesProvider` + `useI18n` hydration-safe) |
| **Base de Dados & ORM** | PostgreSQL (compatível com Neon / Supabase), Drizzle ORM + `drizzle-kit`, `postgres.js` |
| **Autenticação & Segurança** | Better Auth (email/password, Google OAuth opcional com account linking, reset/change password, delete account), Rate Limiter *sliding-window*, Cloudflare Turnstile opcional, Resend opcional |
| **Testes** | Vitest (testes unitários determinísticos de adaptadores, vitrine, geração de `username`, segurança, email, exportação, validações, serviços, i18n e rotas) |

---

## Arquitetura e Decisões Técnicas

1. **Adapter Pattern Backend-Only (`src/lib/adapters/`):** As chaves do TMDB nunca saem do servidor. `unifiedSearch` executa `Promise.allSettled` com degradação graciosa se um dos fornecedores externos falhar.
2. **Next.js 16 Cache Components & Partial Prerendering:** Nenhuma rota usa `dynamic = 'force-dynamic'`. Dados públicos estáveis (capas oficiais da vitrine em `getShowcaseMedia()` com `cacheLife('days')`, pool rotativo de tendências em `getHeroShowcasePool()` com `cacheLife('hours')` e `sitemap.ts` com `cacheLife('max')`) usam `'use cache'`, enquanto todo o acesso a dados de *request* (`headers()`, sessão e parâmetros dinâmicos) é isolado dentro de limites `<Suspense>`, permitindo pré-renderizar *shells* estáticos imediatos.
3. **Agregações 100% em PostgreSQL (`src/lib/users/profile.service.ts`):** Os indicadores do perfil público (`COUNT`, `SUM(progress)`, `ROUND(AVG(score), 2)`, distribuições por `status`, `type` e `score`) são calculados em 4 queries SQL paralelas via Drizzle, sem carregar coleções inteiras em memória Node.js.
4. **Segurança Anti-IDOR & Privacidade:** Todas as mutações de `/api/entries/[id]` filtram simultaneamente por `and(eq(id, entryId), eq(userId, session.user.id))`, e o perfil público projeta estritamente `{ id, name, username, avatarUrl, bio, createdAt }` sobre o índice funcional `lower(username)`.

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/[...all]/      # Better Auth handlers + rate limit & Turnstile guard
│   │   ├── entries/            # GET/POST /api/entries, PATCH/DELETE /api/entries/[id] & GET /api/entries/export
│   │   ├── health/             # GET /api/health (SELECT 1 + latência PostgreSQL)
│   │   ├── media/tv-seasons/   # GET /api/media/tv-seasons/[externalId] (temporadas TMDB em cache)
│   │   ├── media/details/      # GET /api/media/details/[type]/[externalId] (ficha completa TMDB/AniList em cache)
│   │   ├── profile/            # PATCH /api/profile (nome, avatar e bio até 160 chars)
│   │   ├── search/             # GET /api/search (TMDB + AniList com rate limit)
│   │   └── users/[username]/   # GET /api/users/[username] (perfil, stats, top 4 highlights e entradas)
│   ├── error.tsx & not-found.tsx # Páginas globais editoriais + PT/EN
│   ├── forgot-password/        # Pedido seguro de recuperação de palavra-passe
│   ├── reset-password/         # Redefinição de palavra-passe com Suspense + validação de token
│   ├── privacy/ & terms/       # Páginas legais bilingues PT/EN e atribuição oficial TMDB/AniList
│   ├── robots.ts & sitemap.ts  # Metadados SEO estáticos para crawlers
│   ├── icon.tsx & apple-icon.tsx # Favicon 64x64 e Apple Touch Icon 180x180 da marca Koma via next/og
│   ├── opengraph-image.tsx     # Cartão OpenGraph 1200x630 da página inicial
│   ├── library/                # Estúdio autenticado widescreen (rail desktop, bottom nav mobile, Ctrl+K, 3 abas)
│   ├── login/ & register/      # Autenticação split-screen com Google OAuth opcional, capas reais, toggle de password e Turnstile
│   └── u/[username]/           # Perfil público com bio, Destaques Top 4, not-found.tsx & opengraph-image.tsx
├── components/
│   ├── auth/                   # AuthVisualPanel, GoogleAuthButton, PasswordInput, TurnstileWidget e formulários split-screen
│   ├── home/                   # LandingView cinematográfica (Hero rotativo de 5 tendências, showcase grid, ranked highlights e rodapé legal)
│   ├── legal/                  # LegalDocumentView bilingue para Privacidade e Termos
│   ├── library/                # Workspace (rail + mobile bottom nav), Spotlight ⌘K com recomendações rotativas, cartões e modais animados
│   ├── profile/                # Header com bio, ProfileHighlightsStrip (Top 4), Stats e biblioteca pública
│   ├── providers/              # PreferencesProvider (idioma PT/EN hydration-safe)
│   └── shared/                 # AccountMenu, KomaLogo (SVG + wordmark), motion-primitives (framer-motion), VirtualizedMediaGrid & LocaleControls
├── db/                         # Cliente postgres.js pooled, schema Drizzle e migrações SQL incrementais
├── lib/                        # Adaptadores, showcase cacheado (TMDB/AniList), auth + username, segurança, email, serviços e Zod v4
│   └── media/                  # tv-seasons.ts (mapeamento temporada/episódio) e tv-seasons.service.ts (cache)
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

# Opcionais de Produção v2.0 (degradação graciosa automática se omitidos)
RESEND_API_KEY=""
EMAIL_FROM="Koma <noreply@koma-list.vercel.app>"
NEXT_PUBLIC_TURNSTILE_SITE_KEY=""
TURNSTILE_SECRET_KEY=""

# Opcional — Google OAuth (degradação graciosa automática se omitido)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

> A API GraphQL do **AniList** é pública e não requer chave. **Resend**, **Cloudflare Turnstile** e **Google OAuth** (`GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`) são 100% opcionais: sem essas variáveis, o botão Google e o widget CAPTCHA ficam ocultos e os links de recuperação de palavra-passe são registados na consola local em desenvolvimento. Quando o Google OAuth está ativo, utilizadores novos recebem automaticamente um `username` único normalizado e contas existentes com o mesmo email podem ligar-se via *account linking* confiável (`trustedProviders: ['google']`).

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
