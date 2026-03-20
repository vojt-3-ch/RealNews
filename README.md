# TheOnlyRealNews

Prémiově vypadající „seriózní" news web (Next.js 15 App Router) s absurdní satirou v češtině.

> Poznámka: Aplikace záměrně paroduje konspirační styl. **Negeneruje nenávist vůči chráněným skupinám**.

---

## 🚀 One-Key Setup for Free OpenRouter Users

Aplikace funguje **zadarmo** s OpenRouter API (100请求/den zdarma) nebo bez jakéhokoliv API v mock režimu.

### 1. Lokální vývoj (npm run dev)

```bash
# 1. Získej free OpenRouter API key
goto https://openrouter.ai/keys

# 2. Zkopíruj .env.example do .env.local
copy .env.example .env.local

# 3. Nastav OPENROUTER_API_KEY
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# 4. (Volitelně) Nastav lokální PostgreSQL
docker compose up -d

# 5. Spustit
npm install
npm run dev
```

→ Otevři **http://localhost:3000**

---

### 2. Vercel Deployment

#### One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/RealNews)

#### NEBO CLI Deploy

```bash
npm i -g vercel
vercel login
vercel --prod
```

#### Nastavení proměnných (Vercel Dashboard → Settings → Environment Variables)

| Proměnná | Hodnota | Povinné |
|----------|---------|----------|
| `DATABASE_URL` | [Získej zdarma na Neon](https://neon.tech) - zkopíruj connection string | ✅ Ano |
| `OPENROUTER_API_KEY` | [Získej zdarma na OpenRouter](https://openrouter.ai/keys) | ✅ Ano |
| `CRON_SECRET` | Náhodný string (např. `openssl rand -hex 32`) | ✅ Ano |
| `LLM_PROVIDER` | `openrouter` | Ne (výchozí: mock) |

**💡 Neon tip**: V connection stringu nahraď `sslmode=require` za `?schema=public&sslmode=require`

---

### 3. Docker Deployment

```bash
# 1. Uprav .env nebo vytvoř .env.prod
cp .env.example .env.prod

# 2. Nastav proměnné
OPENROUTER_API_KEY=sk-or-v1-...
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/realnews

# 3. Spust
docker compose up -d
```

→ Otevři **http://localhost:3000**

---

### 4. Railway / Render Deployment

#### Railway

1. Přihlas se na [railway.app](https://railway.app)
2. "New Project" → "Deploy from GitHub repo"
3. Nastav proměnné:
   - `DATABASE_URL` (Railway automaticky vytvoří PostgreSQL)
   - `OPENROUTER_API_KEY`
   - `CRON_SECRET`
   - `LLM_PROVIDER=openrouter`
4. Deploy!

#### Render

1. Přihlas se na [render.com](https://render.com)
2. "New" → "Web Service"
3. Připoj GitHub repo
4. Build command: `npm run build`
5. Start command: `npm start`
6. Nastav proměnné jako výše

---

### 📝 Důležité poznámky

| ⚠️ | Info |
|---|------|
| **Free tier limit** | OpenRouter: ~100请求/den zdarma (stačí pro osobní použití) |
| **Fallback** | Pokud narazíš na rate limit, appka automaticky spadne do **mock režimu** (předgenerované absurdní články) |
| **Satira** | Styl zůstává: **MAXIMÁLNÍ CHAOS 10/10** - všechny články jsou vždy radikální/absurdní česká satira |
| **Bez API** | Appka funguje i bez jakéhokoliv API klíče v čistém mock režimu |

---

## Stack
- Next.js 15 (App Router) + TypeScript (strict)
- TailwindCSS + shadcn/ui-style komponenty (Radix)
- Zustand (persist) + Sonner
- Prisma + Postgres
- RSS ingest + satirická transformace (LLM provider nebo `mock`)
- PWA (service worker přes `@ducanh2912/next-pwa`) + offline cache (Dexie)
- Volitelně Web Push (`web-push` + VAPID)

## ⚡ Rychlý Start

### 1. Stačí vložit API klíč

TheOnlyRealNews potřebuje pouze **jeden** konfigurační parametr:

```bash
# V .env.local nastav:
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**OpenRouter podporuje stovky modelů** - můžeš použít jakýkoli model. Doporučené modely:
- `anthropic/claude-3.5-sonnet` (výchozí)
- `xai/grok-beta`
- `google/gemini-2.0-flash`
- `openai/gpt-4o`

Volitelně můžeš změnit model v `OPENROUTER_MODEL`:

```bash
OPENROUTER_MODEL=anthropic/claude-3.5-sonnet
```

### 2. Spustit

```bash
# Nainstalovat závislosti
npm install

# Vytvořit databázi
npx prisma db push

# Spustit vývojový server
npm run dev
```

### 3. Otevři http://localhost:3000

Appka je připravena! Bez API klíče funguje v mock režimu s předgenerovanými absurdními články.

---

**Žádné další nastavení není potřeba!** 

- Žádné kategorie, filtry, vyhledávání
- Žádné nastavení intenzity - vždy MAXIMÁLNÍ CHAOS 10/10
- Všechny články jsou vždy radikální/absurdní

## Produkce (Vercel + „zadarmo" refresh každých 10 min)
Vercel free tier neumí spolehlivý cron po 5–10 minutách, proto používáme GitHub Actions scheduler.

1) Deploy na Vercel
- Importuj repo do Vercelu
- Nastav env vars:
  - `DATABASE_URL` (doporučeno Neon / Supabase free-tier Postgres)
  - `CRON_SECRET` (náhodný string)
  - volitelně `LLM_PROVIDER=gemini` + `GEMINI_API_KEY`
  - volitelně `REPLICATE_API_TOKEN` + `REPLICATE_MODEL`

2) Zapni GitHub Actions refresh
- V GitHub repo → Settings → Secrets and variables → Actions → New repository secret:
  - `CRON_URL` = `https://<tvoje-app>.vercel.app`
  - `CRON_SECRET` = stejné jako ve Vercelu
- Workflow je v `.github/workflows/refresh.yml` (běží každých 10 minut).

## AI transformace
- Default: `LLM_PROVIDER=mock` (deterministická satira bez externích API).
- `LLM_PROVIDER=gemini`: používá `GEMINI_API_KEY` (a volitelně `GEMINI_MODEL`).
- Pokud provider selže nebo výstup neprojde heuristikou, appka fallbackne na `mock`.

Endpointy:
- `POST /api/transform` – transformace a update článku
- `POST /api/image` – volitelný image gen přes Replicate (Flux)

## Offline & PWA
- Manifest: `public/manifest.webmanifest`
- Ikony: `public/icons/*`
- Offline cache článků: IndexedDB (Dexie) při čtení feedu.

## Web Push (volitelné)
1) Vygeneruj VAPID klíče (např. pomocí `web-push generate-vapid-keys`) a nastav:
- `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (stejný jako `VAPID_PUBLIC_KEY`)

2) Uživatel povolí notifikace v Nastavení.

3) Odesílání:
- `/api/cron/refresh` se po vložení nových článků pokusí poslat notifikaci všem uloženým subscriptionům (pokud jsou VAPID env vars).

## Uživatelské UI
- Header: logo, search, theme toggle, **CHAOS MODE**, Settings
- Levý sidebar: sekce
- Pravý sloupec: „Trendy teď", „Doporučujeme"
- Feed: grid/list + infinite scroll
- Detail: `/clanek/[slug]`

---

## 🚀 Deploy na Vercel

### ⚡ Quick Deploy (1 kliknutí)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/RealNews)

Klikni na tlačítko výše, přihlas se do Vercel a postupuj podle instrukcí. Vercel automaticky rozpozná Next.js projekt a nakonfiguruje build.

### 📋 Manuální deploy

1. **Vytvoř Vercel projekt**
   - Jdi na [vercel.com/new](https://vercel.com/new)
   - Importuj GitHub repozitář

2. **Nastav Build**
   - Framework Preset: `Next.js`
   - Build Command: `npm run build` (nebo nechat prázdné)
   - Output Directory: `.next` (nebo nechat prázdné)

3. **Doporučené nastavení**
   - **Region**: `Frankfurt (eu-central-1)` - nejbližší pro ČR
   - **Node.js Version**: `18.x` nebo vyšší

4. **Nastav Environment Variables** (viz sekce níže)

### 🌐 External Database (Neon / Supabase)

Pro Vercel free tier doporučujeme tyto PostgreSQL providers:

#### Neon (doporučeno)
- ** zdarma**: 512 MB storage, 1 project, suspends after 5 min inactivity
- **Jak nastavit**:
  1. Vytvoř účet na [neon.tech](https://neon.tech)
  2. Vytvoř nový project → zkopíruj connection string
  3. V connection stringu nahraď `sslmode=require` za `?schema=public&sslmode=require`

#### Supabase
- ** zdarma**: 500 MB database, 2 GB bandwidth
- **Jak nastavit**:
  1. Vytvoř účet na [supabase.com](https://supabase.com)
  2. Vytvoř nový project → Settings → Database
  3. Zkopíruj Connection string

### 🔧 Environment proměnné

Nastav tyto proměnné v **Vercel Dashboard → Settings → Environment Variables**:

| Proměnná | Popis | Povinné | Výchozí hodnota |
|----------|-------|---------|-----------------|
| `DATABASE_URL` | PostgreSQL connection string (Neon/Supabase) | **Ano** | - |
| `CRON_SECRET` | Secret token pro cron endpoint (náhodný string) | **Ano** | - |
| `LLM_PROVIDER` | LLM provider pro transformaci článků | Ne | `mock` |
| `GEMINI_API_KEY` | Google Gemini API key (pro `gemini` provider) | Ne | - |
| `OPENROUTER_API_KEY` | OpenRouter API key (pro `openrouter` provider) | Ne | - |
| `REPLICATE_API_TOKEN` | Replicate API token (pro image generation) | Ne | - |
| `VAPID_SUBJECT` | VAPID subject (mailto: URL pro push) | Ne | - |
| `VAPID_PUBLIC_KEY` | VAPID public key | Ne | - |
| `VAPID_PRIVATE_KEY` | VAPID private key | Ne | - |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public VAPID key pro client | Ne | - |
| `NEXT_PUBLIC_SITE_URL` | Public URL webu (pro OpenRouter) | Ne | - |

#### Minimální nastavení pro produkci

```env
DATABASE_URL="postgresql://user:password@host:5432/db?schema=public&sslmode=require"
CRON_SECRET="your-secure-random-string"
LLM_PROVIDER="mock"
```

### 🔄 Automatický refresh (GitHub Actions)

Vercel free tier cron je omezený, proto použij GitHub Actions:

1. **Přidej GitHub Secrets** (Settings → Secrets and variables → Actions):
   - `CRON_URL`: `https://<tvuj-projekt>.vercel.app`
   - `CRON_SECRET`: stejný jako v Vercel

2. **Workflow je již nastaven** v `.github/workflows/refresh.yml` - běží každých 10 minut.

### ✅ Po deployi ověř

1. Otevři svůj Vercel projekt v prohlížeči
2. Klikni na **CHAOS MODE** pro vygenerování testovacích článků
3. Ověř, že se články zobrazují ve feedu
4. Zkontroluj Vercel Dashboard → Functions pro případné chyby
