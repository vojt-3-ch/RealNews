# TheOnlyRealNews

Prémiově vypadající „seriózní“ news web (Next.js 15 App Router) s absurdní satirou v češtině.

> Poznámka: Aplikace záměrně paroduje konspirační styl. **Negeneruje nenávist vůči chráněným skupinám**.

## Stack
- Next.js 15 (App Router) + TypeScript (strict)
- TailwindCSS + shadcn/ui-style komponenty (Radix)
- Zustand (persist) + Sonner
- Prisma + Postgres
- RSS ingest + satirická transformace (LLM provider nebo `mock`)
- PWA (service worker přes `@ducanh2912/next-pwa`) + offline cache (Dexie)
- Volitelně Web Push (`web-push` + VAPID)

## Rychlý start (lokální Postgres zdarma přes Docker)
1) Nainstaluj závislosti:

```bash
npm install
```

2) Spusť Postgres:

```bash
docker compose up -d
```

3) Vytvoř `.env.local` podle `.env.example` a nastav:

```text
DATABASE_URL="postgresql://realnews:realnews@localhost:5432/realnews?schema=public"
CRON_SECRET="dev-secret"
LLM_PROVIDER="mock"
```

4) Migruj DB a spusť dev server:

```bash
npm run prisma:migrate
npm run dev
```

5) Naplň feed:
- otevři appku a klikni **CHAOS MODE** (vygeneruje dávku článků), nebo
- zavolej refresh endpoint:

```bash
curl -X POST http://localhost:3000/api/cron/refresh -H "x-cron-secret: dev-secret"
```

## Produkce (Vercel + „zadarmo“ refresh každých 10 min)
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
- Pravý sloupec: „Trendy teď“, „Doporučujeme“
- Feed: grid/list + infinite scroll
- Detail: `/clanek/[slug]`

