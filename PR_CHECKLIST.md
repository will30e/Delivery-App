# PR Checklist

## New Frontend Page
- [ ] Import `API_BASE` and `formatOrderStatus` from `src/config.js` — do **not** define your own.
- [ ] All `fetch()` calls use `` `${API_BASE}/api/...` `` — no hardcoded URLs.
- [ ] Get the user email via `useAuth()` from `context/AuthContext.jsx` — do **not** use `localStorage` or `sessionStorage` directly.
- [ ] Do **not** edit `vite.config.js`.

## PHP Backend
- [ ] Before creating a new file, check if an existing endpoint already covers your feature's scope (e.g., `orders.php` handles GET, POST, and PATCH for orders). Add a new method handler to the existing file instead.
- [ ] New endpoints start with `require_once __DIR__ . '/bootstrap.php';` — this gives you CORS, DB (`$conn`), and `respond()`. Do **not** add your own headers, credentials, or respond function.
- [ ] Use `respond($code, $payload)` for all JSON responses.

## Database Changes
- [ ] If adding or renaming columns/tables, add a migration SQL file in `database/` and note it in your PR description.
- [ ] Verify your PHP column references match the **actual** database column names (check phpMyAdmin, not the migration script — they may differ).
- [ ] Run any new migrations locally in phpMyAdmin before testing.

## Enum Values
- [ ] All enum/status strings use `UPPERCASE_UNDERSCORE` format in the database.
- [ ] If adding a new enum value, update any corresponding frontend helpers in `src/config.js` and filter arrays in page components.

## Local Testing (XAMPP)

The deployed app lives at `/CSE442/2026-Spring/cse-442e/` — your local XAMPP setup must mirror this path.

1. Build the frontend:
   ```
   cd frontend && npm run build
   ```
2. Copy the built frontend into XAMPP htdocs:
   ```
   mkdir -p /Applications/XAMPP/htdocs/CSE442/2026-Spring/cse-442e
   cp -r dist/. /Applications/XAMPP/htdocs/CSE442/2026-Spring/cse-442e/
   ```
3. Copy the API folder alongside it:
   ```
   cp -r api /Applications/XAMPP/htdocs/CSE442/2026-Spring/cse-442e/api
   ```
4. Open `http://localhost/CSE442/2026-Spring/cse-442e/` in your browser.

Your XAMPP htdocs should look like this:
```
htdocs/
  CSE442/
    2026-Spring/
      cse-442e/
        index.html        ← built frontend
        assets/           ← built JS/CSS
        api/
          bootstrap.php
          config.php
          orders.php
          drivers.php
          ...
```

**Do not** test at `http://localhost:5173` via `npm run dev` — the Vite dev server hides CORS and path issues that only appear in production.

## Before Opening a PR
- [ ] `npm run build` completes with no errors.
- [ ] Tested through XAMPP at `http://localhost/CSE442/2026-Spring/cse-442e/` using the directory structure above.
- [ ] Browser console shows no 404s, CORS errors, or failed fetches.
- [ ] New pages work after a hard refresh (F5), not just in-app navigation.
