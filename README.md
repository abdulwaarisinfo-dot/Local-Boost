# Local Boost

Helps local businesses improve their Google Maps presence.

## Prerequisites

- Docker Desktop (or Docker Engine + Compose plugin)
- Node.js 20+ (for frontend dev)
- Python 3.12+ (for backend dev)

---

## Run with Docker Compose

```bash
cp .env.example .env        # adjust values if needed
docker compose up --build
```

| Service  | URL                        |
|----------|---------------------------|
| Frontend | http://localhost:3000      |
| Backend  | http://localhost:8000      |
| MongoDB  | mongodb://localhost:27017  |

Stop everything:

```bash
docker compose down          # keeps the mongo_data volume
docker compose down -v       # also removes the volume
```

---

## Run locally (without Docker)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example ../.env   # or set env vars directly
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
BACKEND_URL=http://localhost:8000 npm run build
npm start
```

Or with the dev server (no build step needed):

```bash
cd frontend
npm install
BACKEND_URL=http://localhost:8000 npm run dev
```

---

## Run backend tests

Tests use `mongomock-motor` (an in-memory async MongoDB mock), so **no running
MongoDB instance is needed** to run them.  The conftest also sets the database
name to `localboost_test` so a real database is never touched during tests.

```bash
cd backend
pip install -r requirements-dev.txt   # includes numpy + opencv for QR tests
pytest -v
```

> **Why a separate dev file?** `numpy` and `opencv-python-headless` are only
> needed to verify QR-code content in tests.  They are not shipped to production
> (`requirements.txt` does not include them).

To run against a real MongoDB instance (e.g. for integration tests), set
`MONGODB_URI` and the conftest will use the real driver automatically:

```bash
docker run --rm -d -p 27017:27017 --name mongo-test mongo:7
MONGODB_URI=mongodb://localhost:27017 pytest -v
docker stop mongo-test
```

---

## Authentication

Milestone 1 adds cookie-based JWT auth.  Add these to your `.env`:

```
JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRY_HOURS=24
ENVIRONMENT=development          # set to production to enable Secure cookies
CORS_ORIGINS=http://localhost:3000
```

The backend refuses to start when `ENVIRONMENT=production` and `JWT_SECRET`
is missing or shorter than 32 characters.

Endpoints:
- `POST /auth/register` — create account (returns cookie)
- `POST /auth/login` — sign in (returns cookie)
- `POST /auth/logout` — clear cookie
- `GET /auth/me` — current user (requires cookie)
- `POST /businesses` — create business (max 5 per user)
- `GET /businesses` — list your businesses
- `GET /businesses/{id}` — single business
- `PUT /businesses/{id}` — update business

---

## AI review reply drafts (Milestone 3)

Add a Google review to a business, generate an AI reply draft in friendly or professional tone, edit it, approve it, then post it manually in Google Business Profile.

New `.env` variables:
```
OPENAI_API_KEY=sk-...          # required; without it /reviews/{id}/draft returns 503
OPENAI_MODEL=gpt-4o-mini       # any chat model
DAILY_DRAFT_LIMIT=30           # AI generations per user per day
```

New backend endpoints:
- `POST /businesses/{id}/reviews` — add a pasted review (rating 1–5, text ≤ 2000 chars)
- `GET /businesses/{id}/reviews` — list reviews
- `DELETE /reviews/{id}` — remove review and its drafts
- `POST /reviews/{id}/draft` — generate AI reply draft (tone: friendly|professional)
- `PUT /drafts/{id}` — edit draft text
- `POST /drafts/{id}/approve` — mark draft approved

New frontend page:
- `/businesses/{id}/reviews` — paste reviews, generate drafts, edit, approve, copy

**Google Review URL** is now validated to accepted Google hosts only:
`google.com`, `www.google.com`, `search.google.com`, `g.page`, `maps.app.goo.gl`.

---

## Review request links (Milestone 2)

Each business can have one review link. Generate it from the business edit page once you've added a Google Review URL.

New backend endpoints:
- `POST /businesses/{id}/review-link` — generate (or return existing) review link
- `GET /businesses/{id}/review-link` — fetch review link details
- `GET /businesses/{id}/review-link/qr.png` — download QR code (PNG)
- `GET /public/review-links/{slug}` — public: returns business name, city, review URL only
- `POST /public/review-links/{slug}/click` — public: records a click

New frontend pages:
- `/r/{slug}` — public review landing page; one button sends the customer straight to Google
- `/businesses/{id}/review-card` — printable A5 card with QR code

New `.env` variable needed:
```
APP_BASE_URL=http://localhost:3000   # used to build /r/{slug} URLs in QR codes
```

---

## Readable vanity links & printable review card (Milestone 2.7)

Review links are now named after the business ("al-madina-cafe" instead of a
random token).  Owners can edit their slug from the **review card** page.  Old
slugs keep working after a rename (old QR codes never go dead).

### Slug behaviour

- Generated from the business name: Unicode → ASCII, lowercase, hyphens, max 50 chars.
- Collisions get a numbered suffix: `al-madina-cafe`, `al-madina-cafe-2`, …
- Reserved words (`api`, `admin`, `r`, etc.) get a `-biz` suffix.
- **Slug check** (`GET /businesses/{id}/review-link/slug/check?slug=…`) — login
  required, rate-limited to 60 req/min; returns `{available, reason}` only.
- **Slug rename** (`PATCH /businesses/{id}/review-link`) — the old slug is
  permanently retired to `old_slugs` and continues to redirect.
- **Case-insensitive resolution** — a customer typing `AL-MADINA-CAFE` reaches
  the page even though the slug is stored as `al-madina-cafe`.

### QR error correction

The QR code is generated at **ERROR_CORRECT_H** (30 % recovery), the highest
level.  For a typical review URL (~38 bytes):

| Level | Version | Modules | Print size @ 96 DPI |
|-------|---------|---------|---------------------|
| M     | 3       | 29 × 29 | 97.9 mm             |
| H     | 5       | 37 × 37 | 119.1 mm (~27 % larger) |

Both decode correctly at 2 cm print size.  H is chosen because a card may sit
on a counter for months; the extra redundancy is worth the modest size increase.

### PUBLIC_BASE_URL (optional)

If your production domain differs from the Next.js host (e.g. a CDN or custom
domain in front of Render), set this variable so QR codes and public URLs use
the correct domain:

```
# .env
PUBLIC_BASE_URL=https://yourdomain.com   # optional; defaults to APP_BASE_URL
```

**Existing deployments are unaffected** — when `PUBLIC_BASE_URL` is not set,
`APP_BASE_URL` is used as before.  No configuration change is required.

---

## Improved Add / Edit business form (Milestone 2.6)

The Add and Edit business forms are redesigned for non-technical owners (target: under 2 minutes to complete).

**Changes:**
- **Category select** — 16 options (restaurant, cafe, bakery, salon, clinic, dental, pharmacy, gym, clothing, grocery, mobile/electronics, auto workshop, hotel, school, real estate, other); "Other" reveals a custom-text field. Legacy free-text categories map to the closest key automatically.
- **Country / city cascade** — country select (27 countries, Pakistan first); for Pakistan, a city select with 15 major cities + "Other"; for other countries, a free-text city input.
- **Phone with calling code** — country select auto-sets the calling code; national number field separately; combined into international format on save. Phone is optional — blank passes validation.
- **Placeholders and helpers** — every field has grey example text; one-line helper text under complex fields (service area, Maps URL, Review URL, services).
- **Google Review URL help** — inline host validation (red border + error); "Test link ↗" button when URL is valid; collapsible 4-step "How do I find this link?" guide.
- **Services TagInput** — pill-style tag input; press Enter or comma to add; Backspace removes last tag; category-based suggestion chips (up to 6 per category); max 15 services.
- **Required / optional marking** — required fields (name, category, country, city, Google Review URL) marked with red `*`; others marked `(optional)`.
- **Completeness indicator** — live progress bar (0–100%) tracks the 6 optional fields; updates as the owner types.
- **Mobile 375 px** — form card uses `p-4 sm:p-6`; `max-w-xl w-full` prevents edge overflow.

**E2E tests** (Playwright):
```bash
cd frontend
npx playwright test tests/business-form.spec.ts --project="Pixel 7" --trace off
```
8 tests: required-only create, all-fields create, Other category, Other city, chip add, chip remove, edit pre-fill, legacy category mapping.

---

## Customer review helper (Milestone 2.5)

The public `/r/{slug}` page is now a guided review helper. Every customer reaches the same Google review link — no sentiment routing.

**What it does:**
- Shows category-matched chips (e.g. "Great coffee", "Friendly staff") the customer can tap
- Provides sentence starters to help start writing
- Lets the customer type a draft in a textarea
- **Copy & open Google** — copies the draft text to clipboard and opens the Google review page in a new tab, iOS-safe (tab opens synchronously before any async call)
- **Skip** — goes straight to Google without copying
- **WhatsApp share** — shares the draft + link via `wa.me`
- Language toggle: English ↔ اردو (Urdu, with `dir="rtl"`)
- Detects in-app browsers (Instagram, Facebook, WhatsApp) and shows a banner suggesting the system browser

**Analytics** (no personal data stored):
- `open_count`, `copy_count`, `skip_count`, `whatsapp_count` per link
- Shown to the owner in the Review link section of the Edit page
- Counters capped at 9,999; rate-limited per IP (60/min GET, 30/min per IP+slug for events)

Updated backend endpoints:
- `GET /public/review-links/{slug}` — now includes `chips` and `sentence_starters`
- `POST /public/review-links/{slug}/event` — records `open | copy | skip | whatsapp`
- `GET /businesses/{id}/review-link` — now returns `open_count`, `copy_count`, `skip_count`, `whatsapp_count`

New dependency: `slowapi==0.1.9` (rate limiting)

**E2E tests** (Playwright):
```bash
cd frontend
npm run e2e -- --trace off
```
Devices: iPhone 13 (WebKit), Pixel 7 (Chromium), 320 px narrow. All API calls are mocked.

---

## Switching to MongoDB Atlas

Replace `MONGODB_URI` in `.env` with your Atlas connection string:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
```

No other change is needed — the Atlas URI uses the `mongodb+srv://` scheme instead of `mongodb://`.

---

## Deploying to Render

### How the proxy works

On Render the frontend and backend run on different `onrender.com` subdomains.
An `HttpOnly SameSite=Lax` cookie set by the backend would be treated as
cross-site by the browser and silently dropped.

The fix: Next.js rewrites proxy every `/api/*` request from the browser through
the **frontend's own domain** to the backend.  The browser only ever talks to
one origin, so the cookie is same-site and always sent.  `SameSite=None` is
never needed.

```
Browser ──/api/auth/login──► Next.js (frontend.onrender.com)
                                    │
                                    └──/auth/login──► FastAPI (backend.onrender.com)
```

### Backend service (Render Web Service)

| Environment variable | Value |
|---|---|
| `MONGODB_URI` | Your Atlas connection string |
| `DATABASE_NAME` | `localboost` (or your preferred name) |
| `JWT_SECRET` | A random string ≥ 32 characters (generate with `openssl rand -hex 32`) |
| `ENVIRONMENT` | `production` |
| `CORS_ORIGINS` | Your frontend URL, e.g. `https://local-boost.onrender.com` |
| `APP_BASE_URL` | Your frontend URL (same as `CORS_ORIGINS`) |
| `PUBLIC_BASE_URL` | Optional. Set only if QR codes must embed a different domain than `APP_BASE_URL` (e.g. a CDN or custom domain). Omit to inherit `APP_BASE_URL`. |
| `OPENAI_API_KEY` | Your OpenAI key |
| `OPENAI_MODEL` | `gpt-4o-mini` (or any chat model) |
| `DAILY_DRAFT_LIMIT` | `30` (adjust as needed) |

The backend refuses to start if `JWT_SECRET` is absent or shorter than 32
characters when `ENVIRONMENT=production`.

### Frontend service (Render Web Service)

| Variable | Type | Value |
|---|---|---|
| `BACKEND_URL` | **Build-time** | Your backend URL, e.g. `https://local-boost-api.onrender.com` |

**Important — build-time variable**: `BACKEND_URL` is read by `next.config.mjs`
when Next.js builds the standalone bundle.  The rewrite destination is baked into
the build.  You must set `BACKEND_URL` as an **Environment Variable** in Render's
frontend service settings **before** the first deploy (Render passes all env vars
as Docker build args when you use a Dockerfile).

The Dockerfile already declares `ARG BACKEND_URL` and re-exports it as
`ENV BACKEND_URL` so the Next.js build can read it.

**If the backend URL ever changes**, you must redeploy the frontend so the rewrite
destination is updated.

### Deploy steps

1. Create a MongoDB Atlas cluster and copy the connection string.
2. Push this repository to GitHub.
3. In Render, create a **Web Service** for `./backend`:
   - Build command: `pip install -r requirements.txt` (production; `requirements-dev.txt` is for local tests only)
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Set all backend env vars listed above.
4. Note the backend service URL (e.g. `https://local-boost-api.onrender.com`).
5. In Render, create a **Web Service** for `./frontend` using the Dockerfile:
   - Set `BACKEND_URL` to your backend URL (from step 4).
6. Set the backend's `CORS_ORIGINS` and `APP_BASE_URL` to the frontend URL.
7. Redeploy the backend if you changed `CORS_ORIGINS`.

### Proxy considerations

**X-Forwarded-For**: behind the Next.js proxy the backend sees the proxy's IP,
not the user's real IP.  Any future rate limiting must read the
`X-Forwarded-For` header (or use a Render-injected header) rather than
`request.client.host`.

**AI draft proxy timeout**: the Next.js rewrite proxy defaults to 30 seconds.
`next.config.mjs` raises this to 2 minutes (`experimental.proxyTimeout: 120000`)
to accommodate slow OpenAI responses.  If you experience timeouts on very slow
models, increase `proxyTimeout` further and redeploy the frontend.
