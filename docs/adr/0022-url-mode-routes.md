# ADR 0022: Client URL routes for app modes

## Status

Accepted

## Context

[ADR 0013](0013-home-and-library-pages.md) introduced dedicated `home` / `library` surfaces and a topbar mode group, but kept `AppMode` in React state only. Refresh always landed on home, so surfaces could not be shared or referred to by URL while iterating on the product.

Cloudflare Workers already serve the SPA shell for unknown paths (`assets.not_found_handling: "single-page-application"` in `wrangler.jsonc`), so history-mode deep links need no hosting change.

## Decision

- Add `react-router-dom` with `BrowserRouter`. Pathname is the source of truth for `AppMode`; the monolithic `App` shell (MIDI, score, engines) stays mounted.
- Map modes to paths: `/`, `/library`, `/practice`, `/write`, `/free-practice`, `/games`, `/games/falling-lights`, `/games/echo-ghost`, `/games/balloon-pop`.
- Unknown paths replace-navigate to `/`. Cold `/practice` without a loaded score replace-navigates to `/library`.
- Navigating to `home` or `library` unloads the practice score (same as the former `clearToSurface` behavior). Games / Write / Free Practice may keep a loaded score in memory for return-after-exit.
- Settings and library catalog tabs remain non-routed. Score deep links and Capacitor universal links are out of scope.

## Consequences

- Shareable URLs for each top-level surface; browser Back/Forward follows mode history.
- Refresh on a mode path restores that surface (practice still requires an in-session loaded score).
- Supersedes the “no URL router” choice in [ADR 0013](0013-home-and-library-pages.md).
- Private Access HTML bounce still returns to `/` ([ADR 0018](0018-private-access-scores.md)); resume stays sessionStorage-based.

## Code anchors

- `src/routing/paths.ts` — `AppMode` ↔ path map
- `src/main.tsx` — `BrowserRouter`
- `src/App.tsx` — derive mode from location; `navigate` / `Link` for transitions
