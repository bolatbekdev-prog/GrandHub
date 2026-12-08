# Uni grand

Scholarship discovery and preparation workspace built with React, TypeScript, Vite and Vercel Functions.

## Features

- Official Chevening, Erasmus Mundus and DAAD links; search and country filters
- Browser-local saved programs, checklist, progress and JSON export
- Gemini chat through a server-only Vercel AI Gateway endpoint
- Navy/gold winter identity using the supplied logo, glass globe and reduced-motion-aware scroll effects
- Responsive navigation, light/dark themes and privacy FAQ

Fictional mentors and the simulated community are no longer exposed. Existing browser data is not deleted. Bookmarks/checklists remain local, without account or cross-device synchronization. Application dates must be verified with official providers. AI does not browse live sources and can make mistakes.

## Development

Use Node 20.19+ or 22.12+. Run `npm ci`, `npm run dev`, and `npm run build` (includes TypeScript checking). `npm run preview` serves the static build only; use `vercel dev` or a Vercel deployment to test `/api/chat`.

On Vercel, chat authenticates using the per-request `x-vercel-oidc-token` (or `VERCEL_OIDC_TOKEN` locally), or an existing server-only `AI_GATEWAY_API_KEY`. AI Gateway access/credits must be enabled for the team. Model: `google/gemini-3.5-flash-lite`, verified in the live catalog. Never put credentials in VITE variables. Requests are limited to 12 messages, 18,000 serialized characters, 1,200 output tokens and a 25-second upstream timeout. Error responses never expose credentials or raw provider errors.

Chat text is sent through Vercel AI Gateway to Google; it is not saved by the application. Avoid sensitive personal information. Configure a project budget and edge rate limit before increasing public traffic.

## Visual assets

`public/assets/uni-grand-logo.png` is the user's supplied logo, displayed non-destructively with a circular CSS frame. `public/assets/winter-globe.png` was created with the built-in imagegen tool. Prompt: a photorealistic navy Earth inside a winter glass snow globe, gold orbit, frosted continents, crystalline snowflakes and gold stars, transparent background, no text. Scroll movement is implemented with Framer Motion; reduced-motion preferences disable it.

## Attribution

Original repository: https://github.com/utebaevabdirasul-sudo/GrandHub
MIT license and original copyright retained in LICENSE.
