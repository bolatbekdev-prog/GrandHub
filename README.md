# Uni grand

Responsive scholarship discovery and preparation workspace built with React, TypeScript and Vite.

## Features

- Official Chevening, Erasmus Mundus and DAAD program links
- Search and country filters, saved programs
- Preparation checklist, progress and JSON export
- Light/dark theme, mobile navigation, FAQ and privacy explanation
- Sample mentor profiles, search/filter, accessible dialogs and local message drafts
- Local community questions, replies, likes, search and category filters
- Floating guidance chat with topic shortcuts, official source links and clear demo labeling

## Data and limits

Bookmarks and checklist are stored only in this browser (localStorage), with safe parsing and storage failure handling. No account or cross-device synchronization. Mentor profiles are fictional samples and messages are local drafts only. Forum posts/replies/likes persist in this browser and are not shared. The assistant uses deterministic prepared guidance, not a generative AI service; chat is not persisted. Translations and user accounts are not implemented. This release is not the full product shown in the reference video. Program application windows must be checked at the official source.

## Development

Node 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Build includes strict TypeScript checking. Vercel uses npm ci and serves dist. No credentials or environment variables are required for this release.

## Verification

Production build and typecheck passed. Browser checks confirmed bookmarks and checklist survive reload; no browser warnings/errors were captured in those flows. Additional browser checks covered question creation, replies surviving reload, mentor draft saving, assistant CV guidance and 390px mobile layouts.

## Attribution

Original repository: https://github.com/utebaevabdirasul-sudo/GrandHub
MIT license and original copyright retained in LICENSE.
