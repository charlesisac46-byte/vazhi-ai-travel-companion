# Vazhi Cloudflare migration

Status: planning; not deployed. Keep the original Base44 app running. This branch starts from security-hardening; synchronize the latest verified Base44 source before implementation.

## Architecture
- Workers Static Assets: existing React/Vite frontend with SPA fallback.
- Workers API: port all nine functions (chatReply, estimateFare, generatePlan, getFareRates, getLiveCrowd, nearestBusStop, speakReply, transcribeVoice, translatePlan). Replace Deno and Base44 SDK calls with explicit service interfaces.
- D1: migrate BusRoute, ChatMessage, FareRates, GeoCache, Place, Plan, User. Enforce ownership on the server for every private record; public reads and admin writes must be explicit.
- Authentication: choose a maintained identity provider supporting email verification, password recovery, Google OAuth and MFA; do not export passwords or session tokens. Existing accounts may need re-verification.
- AI: evaluate Workers AI for Tamil/English and speech quality, or retain existing providers with Worker secrets. Add server-side quotas and validated media uploads. R2 only if uploads require durable storage.

## Cutover gates
1. Sync source and lockfile; baseline tests.
2. Implement and test database schema, API contracts and identity.
3. Export authorized records securely, validate counts and ownership, verify data licenses. Do not commit personal records or credentials.
4. Deploy isolated staging with no production data; test mobile/desktop, accessibility, auth, fare, itinerary, AI, voice, and cross-account isolation.
5. Review costs and obtain approval for paid resources if required.
6. Verify data migration and rollback before changing public DNS or retiring Base44.

Do not claim independence until all Base44 SDK, platform auth, hosted API and required asset dependencies are removed or explicitly replaced. No production changes have been made by this planning commit.
