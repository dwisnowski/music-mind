# ADR 0020: Stuck-note flash + hand-split hint popover

## Status

Accepted

## Context

Feedback wait-for-me ([ADR 0001](0001-mvp-practice-architecture.md)) advances when the expected pitch set is played. The dock keyboard and (when enabled) Williams LEDs already show expected keys immediately, and a dock status line lists note names. Players who stall on a chord or interval still need a more visible nudge: physical LED attention plus a clear bass/treble breakdown of what remains to press. Settings already persist `LightProfile.mode` (`off` | `noteOn`), but reaching that panel mid-practice is awkward.

## Decision

- After **4 seconds** on the same Feedback event without advancing, activate a **stuck hint**: flash Williams practice-channel LEDs on the **remaining** expected MIDI notes, and show a popover of note names split **Bass (left)** / **Treble (right)** from `ScoreNote.staffIndex`.
- Manual **Show hint** and the existing **3-wrong auto-hint** open the same popover and start flashing immediately (bypass the dwell timer).
- Dock keyboard expected highlights and status text stay as they are; the popover is an additional surface.
- When lights are off or the device is non-Williams, the popover still appears; physical flash is a no-op.
- Add a **Key lights on/off** toggle on the practice `score-listen-bar` that flips `LightProfile.mode` between `"noteOn"` and `"off"`, sharing persistence with Settings → LightsPanel.

## Consequences

- Stuck hints are silence-based, not tempo-graded; wrong notes do not reset the 4s dwell clock.
- Partial chords update the popover and flash set to remaining pitches without restarting the timer.
- Listen / games / Free Practice / Write clear stuck UI; practice-only listen-bar toggle (Write bar unchanged).
- Code anchors: `src/practice/feedbackEngine.ts` (`expectedByStaff`), `src/lights/williamsLights.ts` (flash loop), `src/ui/StuckHintPopover.tsx`, `src/App.tsx` dwell + listen-bar toggle.
