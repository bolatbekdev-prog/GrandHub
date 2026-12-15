# Uni grand

Uni grand helps young people in Karakalpakstan find official international scholarship sources and plan their applications. It is not a grant provider, application portal for the listed programs, or a payment service. All grant applications must be submitted through each program's official website.

React 18, TypeScript, Vite, Framer Motion and Vercel Functions. Karakalpak (Latin), Uzbek, Russian and English UI; light/dark themes; keyboard focus and reduced-motion support.

## What is implemented

- 16 source-linked programs, search and filters, saved grants, 12-month overview, preparation checklist, basic profile planning and JSON export.
- Responsive navigation. On smaller screens, only the navigation row scrolls horizontally.
- Browser-local storage when signed out; Google sign-in via Firebase Authentication and cross-device saved grants, checklist and eligibility answers in Firestore.
- Mentor applications stay private and pending until an administrator approves them. Only approved mentor profiles enter the public directory. Mentor questions are written to Firestore and success is shown only after the write succeeds.
- Server-side AI with direct Google Gemini API first and Vercel AI Gateway fallback. Keys are server-side only. The current prompt includes official program URLs and asks the model not to invent deadlines or eligibility.
- Firestore access rules are in `firestore.rules`, scoped to the named database in `firebase.json`.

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

## Firebase setup

This app uses Firebase Authentication and a named Cloud Firestore database. The current database ID is configured in `firebase.json`; the browser SDK connects to that ID instead of `(default)`.

1. In Firebase **Authentication → Sign-in method**, enable Google. Add `uni-grand.vercel.app` under **Settings → Authorized domains** if it is not already listed.
2. Register a Web app in **Project Overview → Add app → Web** and copy its `firebaseConfig` values into `.env.local` using the variable names in `.env.example`.
3. In Cloud Firestore, open the configured `ai-studio-...` database and select its **Rules** tab. Publish the contents of [`firestore.rules`](firestore.rules) for that database. Alternatively, use Firebase CLI with the checked-in `firebase.json` and `firebase deploy --only firestore:rules`.
4. Add the same `VITE_FIREBASE_*` values to Vercel **Project → Settings → Environment Variables**. Also add `FIREBASE_API_KEY` with the Firebase Web API key for the server-side AI token lookup. These Firebase web config values are public client configuration; never upload a service-account private key.
5. Redeploy Vercel after adding the variables. The web app uses Firebase popup sign-in, so allow popups for the site in the browser.

Firestore rules keep profiles, saved grants, checklists and eligibility data private to each user. Admin privileges do not come from a profile field: to designate the trusted owner account, get its UID from **Authentication → Users**, then create a document at `admins/{UID}` in the configured database. Keep writes to the `admins` collection disabled for client users. Only that account can read pending applications and approve or reject mentors.

### Set the first administrator

There is intentionally no public admin registration button. Mentor review appears in the account menu only when the signed-in UID has an `admins/{UID}` document in the configured database.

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

The chat limits each request to 12 messages, 3,000 characters per message, 18,000 serialized characters, 1,200 generated tokens and 25 seconds. A signed-in request is associated with its Firebase user ID; anonymous requests use the caller IP. The eight-per-minute guard is in-memory per function instance, so it is best-effort and not a global distributed quota. Chat messages go to the selected AI provider and are not stored by this app. Don't enter sensitive personal data. The UI reminds users to verify facts and deadlines through official sources.

## Verified official links

`src/data/grants.ts` stores official URLs and a `verified` date. The KSU exchange link opens the university's official International Relations and Academic Mobility service page; it does not claim an active exchange intake. The MEXT link points to the Japanese Embassy in Uzbekistan's program page. No current deadline is shown unless confirmed from the official call. Run `npm run check-links` before release and update `verified` dates only after checking the destination.

## Data and safety notes

- Signed-out bookmarks, checklist, language, theme and eligibility answers are stored in this browser. On first Google sign-in, the saved list and checklist are merged into the account. Later sign-ins load account data from Supabase.
- Mentor application contact details remain private in `mentor_applications`; public mentor cards come from `mentor_directory` after admin approval. Student-to-mentor messages are readable only by their sender, recipient and admin.
- An account cannot promote itself to `admin` or `mentor` by editing its profile. Admin membership is controlled through the Firestore `admins` collection, which client rules do not allow users to change.
- Mentor authentication, data sync and approval require Firebase Authentication, the named Firestore database and its rules to be configured. Until those are configured, sign-in is unavailable and local planning still works.

## Assets and attribution

The supplied logo is `public/assets/uni-grand-logo.png`; `public/assets/winter-globe.png` supplies the winter globe artwork. MIT license and upstream attribution remain in `LICENSE`.
