# Changelog

## 2026-12-10 — Bilingual supporter portal

- Rewrote the home page to clearly explain the product: funding, incubation, technology credits, and project-to-supporter introductions.
- Removed the vague marketing phrase and introduced a task-focused headline.
- Added Arabic/French language switching and translated core navigation, forms, opportunity listings, supporter workflows, and readiness checklist.
- Added a dedicated public project directory for companies, investors, and support organizations.
- Added explicit project-owner consent before public listing and a public summary requirement.
- Added supporter interest requests, owner inbox, and request status updates.
- Added private project PDF/image uploads with owner-only storage paths and signed file access.
- Added an authenticated project-readiness Edge Function.
- Added Realtime updates for the public project directory and support request inbox.
- Added privacy grants and RLS protections so public listings do not disclose account contact details.
- Updated mobile-first UI/UX, responsive cards, search/filter controls, navigation, dashboard, and page metadata.
- Added the active site's origin as the email-confirmation redirect target.

See README.md and supabase/migrations/ for setup and database details.

## 2026-12-10 — Refined color system and authentication

- Refined the visual palette around forest green, jade, warm gold and ivory.
- Rebuilt the sign-in and sign-up modal as a responsive two-panel experience.
- Added dedicated account tabs, role selection cards, password visibility control, secure-account context and privacy guidance.
- Added Arabic/French copy and clearer messages for common authentication errors.
- Added graceful feedback when Supabase configuration is missing.
