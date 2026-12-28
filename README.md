# Editing Bay

Machine Cinema review gallery. Implementation is developed in review branches.

## Git-linked Vercel project

The `editingbay` Vercel project deploys this repository on each push. The gallery needs verified media files that stay out of Git, so these deploys cannot build it. The root `vercel.json` serves the holding page in `public/` in place of a 404. Publish the real gallery from a verified `dist/` build, as the review-branch README describes.

## Production desk

The separately hosted review gallery and the production desk have different storage needs. The desk runs at `/desk/`. Run `npm ci`, `npm run build`, then `python3 -m http.server 3000 --directory public`. Only the built `public/` directory is served. With no cloud configuration, the desk still uses its original local slate.

### Private cloud setup

1. Apply the SQL under `supabase/migrations` to a dedicated Supabase project. Keep the `editingbay` schema private. Only the two invoker functions in `public` need Data API access.
2. Leave email confirmation enabled. From an administrative connection, add the approved lowercase email to `editingbay.members` with role `owner`. The table starts empty. Add editors only with explicit permission. All members can read and edit the same projects. Only the database administrator manages membership. Supabase's default email service is limited to organization team addresses. Set up custom SMTP before onboarding external editors.
3. Set the project origin and publishable key in `src/supabase-config.js` and set both desk CSP connect-src directives in `vercel.json` to that exact origin. Never put a server credential or a project's private content in Git. Build with `npm run build`.
4. In the browser holding the original slate, choose **Cloud sync**. Copy the verification link from your email into the sign-in dialog. Choose **Back up and sync** once. The upload is atomic and only allowed for an empty cloud slate. No files are moved in Drive. On another device sign in and choose **Open cloud slate**. Existing local data stays separate. Use **Export slate** to save a portable snapshot.
5. While cloud mode is on, edits save directly to Postgres. A visible desk checks for changes every 30 seconds and on focus. It pauses refresh during editing. If an edit conflicts, copy your pending changes before closing, refresh, and reapply them to the latest version. A failed save is not queued. Signing out returns to this browser’s unsynced local copy. On a shared device, an existing local copy remains visible after sign-out.

Each row in `editingbay.projects` contains the stable project ID, its JSON document, a revision and update metadata. Administrative edits should target specific IDs and check the current revision. The trigger advances the revision for all edits. Never replace a slate with a stale export.

### Verification

Run `npm test` to exercise the migration and access policies in an isolated PostgreSQL-compatible test database. For the browser test, run `npm run build:test`, serve `public/` on port 3000, run `python tests/sync.py` with Playwright and Chromium installed, then restore the normal bundle with `npm run build`. The test intercepts sign-in and RPC calls and uses synthetic data only.
