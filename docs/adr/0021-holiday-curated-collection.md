# ADR 0021: Holiday curated collection

## Status

Accepted

## Context

Library browse ([ADR 0013](0013-home-and-library-pages.md), [ADR 0019](0019-library-grid-and-recent.md)) exposes Quick start, Remote (MuseTrainer + Arabesque), Personal, and Recent. Holiday / Christmas repertoire in those catalogs is thin: Carol of the Bells and Nutcracker excerpts on MuseTrainer/Arabesque, plus one Access-gated Personal Carol of the Bells. Users want a single place that is just holiday music.

Other public MusicXML sources were checked: MuseTrainer and [Easy-Piano-Note-System](https://github.com/PracticalEngineering/Easy-Piano-Note-System) serve CORS `*` `.mxl` suitable for client `fetch`. NextScore advertises open MusicXML downloads but `nextscore.org/assets/…` does not return `Access-Control-Allow-Origin`, so it cannot be a remote catalog without a Worker proxy (ruled out in [ADR 0005](0005-musetrainer-remote-library.md)). Melody-only lead sheets (e.g. dacapo Jingle Bells) are a poor fit for Feedback hand-split practice.

## Decision

- Add a **Holiday** disclosure in the Library UI (same pattern as Quick start), open by default, with open/closed stored in `localStorage` (`music-mind:holiday-open`).
- Populate it from a **static curated list** (`HOLIDAY_SCORES`) of absolute HTTPS paths: MuseTrainer GitHub Pages piano `.mxl` plus Easy-Piano-Note-System Christmas-group `.mxl` (public domain / CPDL editions).
- **Do not vendor** those score trees into `public/samples/`. **Do not** add NextScore as a remote library until CORS (or an explicit proxy ADR) exists.
- Reuse the existing catalog search query to filter Holiday titles when the user types in the Library search field.
- Leave Personal Carol of the Bells unchanged. Gaps such as Jingle Bells / Deck the Halls remain manual Open-file downloads from other sites until a CORS-safe piano source appears.

## Consequences

- Holiday browsing and loads need network access for those remote URLs; offline users still have Quick start and local file load.
- Some EPNS Christmas editions are choral / multi-staff; they still parse as MusicXML but may feel denser than easy piano.
- Catalog membership is curated in-repo; adding or removing a title is a code change, not a remote catalog parse.
- Extends [ADR 0005](0005-musetrainer-remote-library.md), [ADR 0007](0007-arabesque-remote-library.md), and [ADR 0019](0019-library-grid-and-recent.md).

## Code anchors

- `src/score/holidayLibrary.ts`
- `src/ui/LibraryBrowser.tsx`
