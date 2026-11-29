# GrandHub production requirements

Reference: user-provided screen recording, 149.8 seconds, reviewed 2026-11-28.

## Observed experience

- Dark navy interface with blue accents; header navigation to home, about, cities, features, FAQ, contact, mentors and community.
- City cards for London, Paris, New York and Berlin.
- Mentor directory with contact modal (name, email and message).
- Community search, categories, questions, replies, likes and role labels.
- Floating AI assistant answering scholarship and essay questions.
- Uzbek, English, Russian and Karakalpak language menu and theme toggle.
- Grant Explorer, Mentor Match, Deadline Tracker and Community Forum modules.

The recording demonstrates interface behavior; it does not prove server persistence, delivery, identity verification or correctness of AI responses. Audio has not been transcribed.

## Required production behavior

1. Verified user accounts, password recovery, session expiry and server-enforced student/mentor/admin roles.
2. Persistent grant catalog with official source URL, verification date, eligibility, deadline timezone, full details, filtering and bookmarks. Expired opportunities must be identified.
3. Mentor profiles managed by authorized owners/admins, no fabricated ratings or invented credentials. Contact requests are durable and visible to their intended recipient only.
4. Persistent forum questions and replies with ownership checks, pagination, moderation/reporting and abuse limits. Likes must be unique per account.
5. Private application tracker with statuses, deadlines and calendar export. Changes isolated by user.
6. Server-side AI integration, authenticated usage limits, input limits, timeouts and explicit failure states. No fabricated model replies or browser-exposed secrets. Scholarship advice must link to official sources.
7. Full navigation and translation coverage; accessible dialogs, focus handling, keyboard navigation, reduced motion, readable contrast and responsive mobile layout.
8. Database migrations, backup/recovery configuration, error reporting, deployment checks and environment documentation.

## Acceptance checks

- Two independent accounts cannot access each other's private records or modify each other's posts.
- Refreshing and signing in on another device preserves server records.
- Mentor contact delivery and failure paths are observable; no success message before server acknowledgement.
- Forum creation/reply/report flows persist and respect permissions and limits.
- AI failures remain visible and do not consume unbounded resources.
- No invented user counts, testimonials, mentor ratings or scholarship deadlines.
- Production build and type checking pass; core flows pass in desktop and mobile browser.

## Current baseline and provisioning

Repository currently contains a React/Vite animation demo at commit 99af47e. The reference application's source is absent from upstream as of review. The GitHub copy is bolatbekdev-prog/GrandHub. No GrandHub Vercel project or installed backend integration was returned by the connected UzAgroAI account during inspection.

Backend selection is delegated to implementation by the user. Prefer managed PostgreSQL and managed authentication via Vercel Marketplace, provisioned before implementing account-dependent flows. Do not treat localStorage or seeded mock conversations as a production backend.
