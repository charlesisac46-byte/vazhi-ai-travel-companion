# Vazhi — initial security and quality audit

Date: 2026-12-27. Tests executed against the Base44 source sandbox, not a fresh GitHub clone or production deployment.

## Results
- ESLint: pass.
- Vite production build: exit 0.
- TypeScript: fail, 250 diagnostics.
- Redirect validation: 5 synthetic cases passed.
- npm audit --omit=dev: 10 reported vulnerable packages (7 high, 3 moderate, 0 critical).
- Basic source scan: no matches for common OpenAI/GitHub/Google key or private-key patterns; not a comprehensive secret scan.

## Findings and remediation priorities
1. Update vulnerable dependencies: axios, engine.io-client, follow-redirects, react-router, source-map-js, ws, zod (high); moment, postcss-selector-parser, react-router-dom (moderate). Test major upgrades in isolation.
2. Resolve TypeScript diagnostics, particularly MFA and shared component props.
3. Review server-side quotas and request size limits for paid AI endpoints. Authentication exists for speech endpoints, but no explicit per-user quota was observed in those handlers.
4. Restrict transcription input to authorized audio objects and validate URL, size and media type; downstream URL handling has not been verified.
5. Review browser storage retention and account isolation for guest plans and caches.
6. Verify deployed entity access rules with two synthetic accounts. ChatMessage declares owner-based rules; BusRoute declares admin-only writes. User role protection depends on platform enforcement and remains unverified.
7. Fare refresh fallback currently records a new verifiedAt even when sources are unavailable. Distinguish planning defaults from verified fares.
8. Verify dataset redistribution licenses; GTFS and metro fare sources are referenced but licensing has not been established.
9. Add reproducible dependency lockfile and CI tests. A lockfile exists in the Base44 runtime but was not in the original source listing imported into GitHub.

## Scope limitations
No production penetration test, real-account isolation test, browser/mobile end-to-end test, full secret history scan, or license clearance performed. Keep repository private. No production changes made.
