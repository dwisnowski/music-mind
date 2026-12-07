# ADR 0023: Score-driven Falling Lights (piano-roll)

## Status

Accepted

## Context

[ADR 0006](0006-timed-falling-lights.md) ships Falling Lights as a timed mini-game with fixed home keys (C3 / C5) and an in-client generated pattern — explicitly without MusicXML. Practice already loads any library score into an in-memory `LoadedScore`, and mode navigation preserves that score except on home/library. Players want to open Falling Lights from `/practice` and play the **selected sheet music** as falling targets, then return to practice without losing the song.

## Decision

- **Dual content modes** for Falling Lights:
  - **Generated** (Games hub, no practice score): keep ADR 0006 behavior — C3/C5 lanes and `buildFallingLightsPattern`.
  - **Score** (launched from practice with a loaded `LoadedScore`): piano-roll — one falling target per filtered MusicXML note at its MIDI pitch; grade by pitch + timing windows from ADR 0006.
- Map score events with existing `filterEventByHand` and optional start at the Feedback practice cursor (remaining score). Timestamps stay in quarter-note units; user BPM converts to wall time like Listen.
- Exit: score-driven run → `/practice` (score stays loaded); generated run → `/games`.
- Practice listen bar gains a **Falling Lights** control; Games hub Play path unchanged.

## Consequences

- Extends ADR 0006 without replacing the generated drill; canvas and judging must support arbitrary MIDI X positions and per-target pitch match.
- Dense library scores can produce long runs; no artificial beat cap in v1 (finish when all targets are judged).
- Dock keyboard / MIDI note-ons already route into Falling Lights while active — score mode uses all pitches, not only home keys.
- Cross-links: [ADR 0006](0006-timed-falling-lights.md), practice score load from [ADR 0001](0001-mvp-practice-architecture.md) / [ADR 0013](0013-home-and-library-pages.md).
- Stage visuals (duration bars + in-canvas keyboard) are specified in [ADR 0024](0024-falling-lights-bar-stage.md).


## Code anchors

- `src/games/fallingLights/` — `scorePattern.ts`, engine dual-mode start, piano-roll canvas
- `src/App.tsx` — practice handoff, launch source, Exit routing
