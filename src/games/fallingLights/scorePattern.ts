import type { Hand, LoadedScore } from "../../score/types";
import { filterEventByHand } from "../../score/types";
import type { GameLane } from "../types";

/** Minimum bar height in quarter beats so short notes stay visible. */
export const MIN_DISPLAY_DURATION = 0.12;

/** One falling note derived from a MusicXML timeline event. */
export interface ScorePatternNote {
  /** Beat index from the start of the playable section (after count-in). */
  beat: number;
  midi: number;
  /** Visual bar length in quarter-note beats. */
  duration: number;
  /** 0 = treble/RH, ≥1 = bass/LH — used for color / lane tint. */
  staffIndex: number;
  lane: GameLane;
}

export interface ScorePatternResult {
  notes: ScorePatternNote[];
  title: string;
  midiMin: number;
  midiMax: number;
}

/**
 * Flatten a LoadedScore into timed Falling Lights targets.
 * Beats are relative to the first included event's timestamp (quarter-note units).
 */
export function buildScoreFallingPattern(
  score: LoadedScore,
  hand: Hand = "both",
  startEventIndex = 0,
): ScorePatternResult {
  const start = Math.max(0, Math.min(startEventIndex, score.events.length));
  const notes: ScorePatternNote[] = [];
  let t0: number | null = null;
  let midiMin = 127;
  let midiMax = 0;

  for (let i = start; i < score.events.length; i++) {
    const filtered = filterEventByHand(score.events[i], hand);
    if (filtered.notes.length === 0) continue;
    if (t0 == null) t0 = filtered.timestamp;

    for (const n of filtered.notes) {
      const lane: GameLane = n.staffIndex >= 1 ? "left" : "right";
      notes.push({
        beat: filtered.timestamp - (t0 ?? 0),
        midi: n.midi,
        duration: Math.max(MIN_DISPLAY_DURATION, n.duration || MIN_DISPLAY_DURATION),
        staffIndex: n.staffIndex,
        lane,
      });
      midiMin = Math.min(midiMin, n.midi);
      midiMax = Math.max(midiMax, n.midi);
    }
  }

  notes.sort((a, b) => a.beat - b.beat || a.midi - b.midi);

  if (notes.length === 0) {
    return { notes: [], title: score.title, midiMin: 60, midiMax: 72 };
  }

  return {
    notes,
    title: score.title,
    midiMin,
    midiMax,
  };
}
