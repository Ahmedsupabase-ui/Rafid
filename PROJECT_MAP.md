# RAFID
GitHub reads: use inclusive lines at one commit. Check blob prefix and symbol. If stale, find by name. Expand for dependencies. Never overwrite a file with a slice.
- src/App.jsx @6bcd7d75c9: submitAuth 64-87, loadListings 21-25, toggleSaved 89-94, saveProject 95-108, runReadiness 110-113

## Navigation and checks
- Vite entry: index.html and src/main.jsx. In src, App.jsx coordinates the app, HomeLanding.jsx the home page and SupporterPortal.jsx the supporter flow. Text and data: i18n.js and data.js. Styles: styles.css and tailwind.config.js.
- Client helpers: src/lib/supabase.js and storage.js. Database changes: supabase/migrations. Edge logic: supabase/functions/project-readiness.
- npm install --no-audit --no-fund then npm run build matches CI on Node 22. No npm test script. For UI changes use npm run dev and verify affected flows on mobile in Arabic and French. For permissions check allowed and denied access with test accounts. A build alone cannot validate RLS.
- Reuse Build RAFID results for the exact revision. Keep production migrations separate from validation.

## Focused reads
- Use individual ranges for discovery only. For edits use current full source or a context-checked patch. Preserve unrelated changes and check the resulting diff. Refresh stale entries when practical.
- From root: `bash .github/find.sh submitAuth src/App.jsx`. Literal tracked-source search, five clipped hits per page. Prefix PAGE=2 for more. Pass paths for docs/config and inspect untracked files separately. Exit 1 means no matches.
- For noninteractive checks, bash .github/brief.sh preserves exit status. BRIEF_KEEP=1 keeps a temporary log for follow-up. Avoid secrets, delete after use. Use Git Bash on Windows.
