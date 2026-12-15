# Uni grand

Scholarship discovery and preparation workspace built with React, TypeScript, Vite and Vercel Functions.

## Features

- Official Chevening, Erasmus Mundus and DAAD links; search and country filters
- Browser-local saved programs, checklist, progress and JSON export
- Gemini chat through a server-only Google Gemini API endpoint
- Navy/gold winter identity using the supplied logo, glass globe and reduced-motion-aware scroll effects
- Responsive navigation, light/dark themes and privacy FAQ

Fictional mentors and the simulated community are no longer exposed. Existing browser data is not deleted. Bookmarks/checklists remain local, without account or cross-device synchronization. Application dates must be verified with official providers. AI does not browse live sources and can make mistakes.

## Development

Use Node 20.19+ or 22.12+. Run `npm ci`, `npm run dev`, and `npm run build` (includes TypeScript checking). `npm run preview` serves the static build only; use `vercel dev` or a Vercel deployment to test `/api/chat`.

On Vercel, set `GEMINI_API_KEY` as a Production Secret using a Google AI Studio project on the free tier, with billing disabled. Redeploy after adding the key. No AI Gateway or card verification is used. Model: `gemini-3.5-flash-lite`, whose standard input/output free tier was verified in the official pricing page. Free requests are quota-limited and depend on account/region availability; the application cannot determine or change the Google project's billing tier. Never use a VITE-prefixed secret.

Requests are limited to 12 messages, 18,000 serialized characters, 1,200 output tokens and a 25-second timeout. An in-memory burst guard allows eight requests per minute per IP per instance; this is not a distributed rate limit. Provider errors never expose credentials or raw responses. Run `node --test tests/chat.test.mjs` for request validation, REST mapping and error handling tests.

Chat text goes directly from the server to Google and is not saved by the application. Google's free tier may use content to improve its products. Avoid sensitive personal information. Official references: https://ai.google.dev/gemini-api/docs/pricing and https://ai.google.dev/api/generate-content.


## Visual assets

`public/assets/uni-grand-logo.png` is the user's supplied logo, displayed non-destructively with a circular CSS frame. `public/assets/winter-globe.png` was created with the built-in imagegen tool. Prompt: a photorealistic navy Earth inside a winter glass snow globe, gold orbit, frosted continents, crystalline snowflakes and gold stars, transparent background, no text. Scroll movement is implemented with Framer Motion; reduced-motion preferences disable it.

## Attribution

Original repository: https://github.com/utebaevabdirasul-sudo/GrandHub
MIT license and original copyright retained in LICENSE.
