# Birthday shared-data contract

User task: keep GitHub Pages frontend and host the shared backend on Cloudflare. Data authority: backend/core.js retains the original Sites/D1 ownership, version, soft-delete and capacity rules; backend/migrations/0001_initial.sql adds a unique active note slot constraint. Historical Sites records are not imported automatically.

| Capability | Canonical owner | Rule | Verification |
|---|---|---|---|
| Form | site/letter-typewriter.js and site/cake-studio.js | Preserve existing IME-safe entry, disabled/busy state and drafts on failure | Browser create/edit/failure flows |
| CRUD | backend/core.js and backend/index.js | One active note per browser identity; 24 per board, 10 boards; 50 drawings; owner and optimistic version required | backend/tests/backend.test.mjs |
| Dialog | site/dialogs.js | Existing native dialog wrapper and explicit delete confirmation | Browser delete/cancel and Escape |
| Feedback | site/paper-boats.js and site/cake-studio.js | Server-confirmed success only; preserve values on failure | Browser flows |
| Transport | backend/pages-api.js | Shared fetch adapter for notes and cakes; no visual changes | backend/tests/bridge.test.mjs |
| Scrollbar | site/styles.css and inherited scene styles | Retain current theme and geometry | Existing mobile checks |

Client identity security design: a browser generates a random256-bit visitor capability, stores it under birthday-cloudflare-visitor-v1 and sends it only to the reviewed HTTPS backend API in Authorization. The backend stores only its SHA256 hash. This replaces same-site cookies because the GitHub Pages and Workers domains differ; it does not create an account/login system. Cloudflare account tokens remain exclusively in the deployment CLI, never in frontend code. Clear site storage/new browser/new origin creates a new visitor and cannot recover ownership of older records automatically. Modern Web Locks serialize first creation across tabs; damaged/blocked storage fails closed.

CORS permits only configured exact origins, never wildcard. Writes additionally require the visitor capability, valid JSON, streaming body bounds and server-side ownership/version checks. Backend JSON never exposes the owner hash or visitor capability. Unauthorized edits/deletes are rejected even if the frontend is bypassed.

No automatic retry of mutations. Timeout after submission says the outcome is unconfirmed and asks the visitor to refresh before retrying; form/drawing remains. Deployment gate: enable the frontend only after the real Worker/D1 and staged browser tests pass. November30 those checks passed, and frontend-config.json now enables the shared transport. CI in connected mode waits for Pages and tests the public webpage without transport overrides.

Navigation, artwork, animation, sound, overlays and existing visual tokens remain unchanged. Both notes and cake drawings use the same transport, identity and error handling.

Current-route correction November30: the live chalkboard links only to the shared paper-boat guestbook. cakeStudio is a legacy unlinked route, not an active user feature. Preserve the existing decoration-based cakeGame exactly and do not add a drawing entry. Legacy drawing API validation remains for compatibility; user-facing verification and release wording focus on actual shared notes.
