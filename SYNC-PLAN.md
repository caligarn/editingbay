# Private synchronization — staged, disabled

No real records, assets, credentials, or owner ID are stored in this branch. The existing local-only desk stays usable. Do not merge/enable sync while auth is unresolved.

## Existing account
- Dedicated private Blob created in the existing Vercel project; no public blob and no static read/write credential requested. Vercel's short-lived project OIDC is required. Existing unrelated stores must not be connected or reused.
- Vercel Authentication All Deployments is available on Hobby, but would protect the entire project including its root holding page. Do not change this scope without the user's approval. Passport is Enterprise-only.
- Scoped alternative: register a **Sign in with Vercel** OAuth/OIDC app limited to the owning team, request only openid, allowlisted immutable subject on server, and one-time owner account consent. Auth.js handles PKCE/state/nonce and HttpOnly Secure session cookie. Register callback `/api/auth/callback/vercel`; verify actual callback routing before real use. Do not hardcode any client credentials or subject in public repo. Preserve public root. Outer Deployment Protection can be an extra layer if authorized; do not trust user-supplied proxy headers to identify a user.

## Activation order
1. User approves account/app auth and registration. Configure production-only encrypted env vars `VERCEL_APP_CLIENT_ID`, `VERCEL_APP_CLIENT_SECRET`, `AUTH_SECRET` (generated strong random secret via secure admin path), `EDITINGBAY_OWNER_SUB` (verified immutable Vercel subject, not display name), `EDITINGBAY_ORIGIN` (exact canonical HTTPS origin). Never print or expose secrets.
2. Set `EDITINGBAY_SYNC_MODE=canary` on production only. The canary handler accepts only IDs prefixed `test-` and a separate fixed private Blob. Anonymous GET/PUT/PATCH must deny, wrong user must deny; owner signed in via real account must read/write only synthetic records; cross-origin mutation and stale ETag must fail. Validate Vercel callback route, cookie behavior and Blob OIDC end-to-end. No uploads of actual records until all checks pass. Do not enable on preview.
3. After explicit verified authorization, deploy a client synchronization button that uses same-origin authenticated requests; change CSP connect-src only to 'self' for desk. Export local backup in place, initialize live store once with PUT If-None-Match: *, then use PATCH If-Match with latest ETag, not blind replacement. On conflict fetch latest and prompt only if conflicting fields; never reset local data automatically. GET returns slate only for verified owner. Keep offline local copy on sync error. Switch to live only once owner session and server protection confirmed.
4. Ongoing updates: authenticated owner browser or separately approved least-privilege service access. No permanent Blob read/write tokens in browsers, source, logs, or public URLs. Cloud automation needs separately authorized service authentication (e.g. project-scoped OIDC) with strict issuer/audience/subject, not shared owner credentials or bypass links.

## Tests
`npm run test:sync` exercises synthetic handler against fake store. It tests disabled, anonymous and wrong-owner denial before storage, cross-origin CSRF block, one-time initialization, conditional PATCH conflict, preservation of notes/gates/media, canary prefix restriction, unsafe URL rejection, no browser caching/CORS, and no delete. Real OAuth and Blob operations have **not** been exercised; deployment is deliberately disabled without exact authorization configuration.

Official docs:
- https://vercel.com/docs/sign-in-with-vercel
- https://vercel.com/docs/sign-in-with-vercel/manage-from-dashboard
- https://vercel.com/docs/vercel-blob/private-storage
- https://vercel.com/docs/vercel-blob/using-blob-sdk
- https://authjs.dev/reference/core
