# RAFID
- Vite entry: index.html and src/main.jsx. In src, App.jsx coordinates the app, HomeLanding.jsx the home page and SupporterPortal.jsx the supporter flow. Text and data: i18n.js and data.js. Styles: styles.css and tailwind.config.js.
- Client helpers: src/lib/supabase.js and storage.js. Database changes: supabase/migrations. Edge logic: supabase/functions/project-readiness.
- npm install --no-audit --no-fund then npm run build matches CI on Node 22. No npm test script. For UI changes use npm run dev and verify affected flows on mobile in Arabic and French. For permissions check allowed and denied access with test accounts. A build alone cannot validate RLS.
- Reuse Build RAFID results for the exact revision. Keep production migrations separate from validation.

## Small outputs
Use git diff --stat <base>...HEAD for committed scope plus git status --short for local changes. Inspect relevant hunks and new files. For large searches use git grep -l first.
For noninteractive checks, prefix the command with bash .github/brief.sh (Git Bash on Windows). It returns the command status and limits output. Set BRIEF_KEEP=1 to retain a private temporary log for diagnosis, then remove it. Avoid retaining secrets. Use normal output for interactive commands.

## Search
From root: `bash .github/find.sh project src/App.jsx`. Five matching lines per page, up to 135 characters each. Prefix with PAGE=2 for the next page. Literal case-insensitive search covers tracked source files by default. Pass explicit paths for config, docs or other files. Check untracked files separately. Exit 1 means no matches. For complete context use git grep -n -F or read the relevant range. Inspect all affected callers for cross-cutting changes.
