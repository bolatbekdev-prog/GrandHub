# Uni grand

Uni grand helps young people in Karakalpakstan find official international scholarship sources and plan their applications. It is not a grant provider, application portal for the listed programs, or a payment service. All grant applications must be submitted through each program's official website.

React 18, TypeScript, Vite, Framer Motion and Vercel Functions. Karakalpak (Latin), Uzbek, Russian and English UI; light/dark themes; keyboard focus and reduced-motion support.

## What is implemented

- 16 source-linked programs, search and filters, saved grants, 12-month overview, preparation checklist, basic profile planning and JSON export.
- Responsive navigation. On smaller screens, only the navigation row scrolls horizontally.
- Browser-local storage when signed out; optional Google OAuth via Supabase Auth and cross-device saved grants, checklist and eligibility answers when configured.
- Mentor applications stay private and pending until an administrator approves them. Only approved mentor profiles enter the public directory. Mentor questions are sent to Supabase and success is shown only after the insert succeeds.
- Server-side AI with direct Google Gemini API first and Vercel AI Gateway fallback. Keys are server-side only. The current prompt includes official program URLs and asks the model not to invent deadlines or eligibility.
- SQL schema and RLS are in `supabase/migrations/`. This does not provision a Supabase project or configure Google OAuth by itself.

There are no seeded mentor profiles, user counts, ratings, confirmed current application deadlines or guaranteed eligibility claims. Grant `months` values are empty until an official current cycle is checked; the site asks users to confirm dates on official sources.

## Local development and checks

Use Node 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm test
npm run check-links
```

`npm run check-links` sends network requests to the 16 URLs, follows redirects and reports pages that do not return HTTP 200. Some official hosts may block automated requests; check those manually before changing a link. The script never submits forms or sends user data.

Use `vercel dev` or a Vercel deployment to exercise `/api/chat`; `vite preview` serves the static frontend only.

## Supabase and Google OAuth setup

1. Create a Supabase project and copy its project URL and anon/publishable key.
2. In Supabase **SQL Editor**, run [`supabase/migrations/202612150001_initial_schema.sql`](supabase/migrations/202612150001_initial_schema.sql). This creates profile, saved-grant, checklist, eligibility, mentor application, public approved-mentor directory, and private mentor-message tables and policies.
3. In Supabase **Authentication → Providers**, enable Google. Create a Google OAuth 2.0 Web client in Google Cloud. In the Google client, add the Supabase callback shown by Supabase (usually `https://<project-ref>.supabase.co/auth/v1/callback`) as an authorized redirect URI. Add the client ID and client secret to the Supabase Google provider. Do not put the Google client secret in Vite variables.
4. In Supabase **Authentication → URL Configuration**, set the site URL to `https://uni-grand.vercel.app` and allow the production domain plus the exact Vercel preview URLs you use. A wildcard preview pattern is convenient but grants redirects to matching preview hosts; keep it scoped to your project where possible.
5. Add the matching values in Vercel **Project → Settings → Environment Variables**:
   - `VITE_SUPABASE_URL` — browser Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY` — anon/publishable key; RLS is mandatory.
   - `SUPABASE_URL` and `SUPABASE_ANON_KEY` — server-side copies used to verify a signed-in AI request. Never use a service-role key in the browser.
6. Redeploy Vercel after adding the environment variables. For local work, copy `.env.example` to `.env.local` and use the matching values.

The anon key is intended for browser use; it does not grant access around RLS. The migration restricts account records to their owner, prevents users from changing their role, and permits only an admin RPC to approve/reject mentor applications.

### Set the first administrator

After your own Google account has signed in once, find that account's UUID in Supabase **Authentication → Users**. In the SQL Editor, run this only for your own trusted account:

```sql
update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
```

There is intentionally no public admin registration button. Mentor review appears in the account menu only for a profile whose server-side role is `admin`.

## Gemini and AI Gateway setup

For the free Google Gemini Developer API path:

1. Create an API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Add `GEMINI_API_KEY` to Vercel as an encrypted server environment variable for Production (and Preview if wanted). Do **not** name it `VITE_GEMINI_API_KEY`.
3. Optionally set `AI_MODEL`; by default, the server uses `gemini-3.5-flash-lite`.
4. Redeploy. Gemini free-tier quota and model availability depend on Google's current account, location and usage limits.

If `GEMINI_API_KEY` is absent, the endpoint can use `AI_GATEWAY_API_KEY` or Vercel's `VERCEL_OIDC_TOKEN` with `AI_MODEL` set to a live `provider/model` ID. Gateway requests may incur charges; use the direct Gemini key when you want Google's free-tier path. The model catalog is at <https://ai-gateway.vercel.sh/v1/models>.

Set `ALLOWED_ORIGINS` to comma-separated site origins (including the production domain and any preview pattern you intentionally use). The server also accepts the current deployment host. For example:

```text
ALLOWED_ORIGINS=https://uni-grand.vercel.app,https://grandhub-silk.vercel.app,https://*.vercel.app
```

The chat limits each request to 12 messages, 3,000 characters per message, 18,000 serialized characters, 1,200 generated tokens and 25 seconds. A signed-in request is associated with its Supabase user ID; anonymous requests use the caller IP. The eight-per-minute guard is in-memory per function instance, so it is best-effort and not a global distributed quota. Chat messages go to the selected AI provider and are not stored by this app. Don't enter sensitive personal data. The UI reminds users to verify facts and deadlines through official sources.

## Verified official links

`src/data/grants.ts` stores official URLs and a `verified` date. The KSU exchange link opens the university's official International Relations and Academic Mobility service page; it does not claim an active exchange intake. The MEXT link points to the Japanese Embassy in Uzbekistan's program page. No current deadline is shown unless confirmed from the official call. Run `npm run check-links` before release and update `verified` dates only after checking the destination.

## Data and safety notes

- Signed-out bookmarks, checklist, language, theme and eligibility answers are stored in this browser. On first Google sign-in, the saved list and checklist are merged into the account. Later sign-ins load account data from Supabase.
- Mentor application contact details remain private in `mentor_applications`; public mentor cards come from `mentor_directory` after admin approval. Student-to-mentor messages are readable only by their sender, recipient and admin.
- An account cannot promote itself to `admin` or `mentor` by editing its profile. Approval runs through the RLS-checked `review_mentor_application` function.
- Mentor authentication, data sync and approval require a Supabase project, the SQL migration and Google provider credentials. Until those are configured, sign-in is unavailable and local planning still works.

## Assets and attribution

The supplied logo is `public/assets/uni-grand-logo.png`; `public/assets/winter-globe.png` supplies the winter globe artwork. MIT license and upstream attribution remain in `LICENSE`.
