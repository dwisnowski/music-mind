# ADR 0024: Falling Lights Synthesia-style bar stage

## Status

Accepted

## Context

[ADR 0023](0023-score-driven-falling-lights.md) added score-driven Falling Lights with a piano-roll of circular orbs. Players expect the familiar Synthesia / falling-piano look: vertical **duration bars** aligned to keyboard columns, an in-stage keyboard, neon glow, and hit sparks — not mid-air orbs over a separate dock keyboard.

## Decision

- Restyle Falling Lights to **duration bars + in-canvas keyboard**: bar bottom reaches the judgment line at note-on; height encodes MusicXML duration (visual only). Generated C3/C5 mode uses the same stage language with short fixed bar lengths.
- Judging remains note-on pitch + timing from [ADR 0006](0006-timed-falling-lights.md) / 0023; no note-off / hold grading in this pass.
- Hide the dock piano keyboard while Falling Lights is active so columns align only with the stage keyboard.
- Out of scope: 3D room perspective, virtual hands, chord labels, sheet-music strip.

## Consequences

- Stage canvas owns key geometry, pointer hit-testing, particles, and hand-colored neon bars.
- Dense scores need min bar height and fade-after-judge so stubs stay readable and judged notes do not pile up.
- Extends ADR 0023; generated Games-hub path keeps ADR 0006 content, new visuals only.

## Code anchors

- `src/games/fallingLights/FallingLightsGame.tsx`, `keyLayout.ts`, `scorePattern.ts`, `engine.ts`
- `src/App.tsx` — hide dock keyboard in Falling Lights
