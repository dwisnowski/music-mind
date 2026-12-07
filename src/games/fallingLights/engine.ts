import { GameClock } from "../clock";
import { gradeTiming, GOOD_WINDOW_MS, isPastMiss } from "../judgment";
import {
  emptySessionScore,
  type GameLane,
  type JudgmentGrade,
  type SessionScore,
} from "../types";
import {
  COUNT_IN_BEATS,
  DEFAULT_BPM,
  DEFAULT_PATTERN_BEATS,
  FALL_BEATS,
  FALLING_LEFT_MIDI,
  FALLING_RIGHT_MIDI,
} from "./constants";
import { buildFallingLightsPattern } from "./patterns";
import type { ScorePatternNote } from "./scorePattern";

export type FallingLightsPhase = "idle" | "countdown" | "playing" | "finished";
export type FallingLightsContentMode = "generated" | "score";

export interface FallingTarget {
  id: string;
  lane: GameLane;
  midi: number;
  staffIndex: number;
  /** Visual bar length in quarter-note beats. */
  durationBeats: number;
  /** Absolute performance.now() when the target crosses the judgment line. */
  hitTimePerf: number;
  judged: boolean;
  /** When the target was judged (for fade-out). */
  judgedAtPerf?: number;
  result?: JudgmentGrade;
}

export interface FallingLightsSnapshot {
  phase: FallingLightsPhase;
  contentMode: FallingLightsContentMode;
  title: string | null;
  bpm: number;
  msPerBeat: number;
  fallDurationMs: number;
  countInBeats: number;
  /** 1-based beat during countdown; 0 otherwise. */
  countInBeat: number;
  targets: FallingTarget[];
  score: SessionScore;
  lastFlash: { lane: GameLane; midi: number; grade: JudgmentGrade; atPerf: number } | null;
  homeKeys: { left: number; right: number };
  midiMin: number;
  midiMax: number;
}

export interface FallingLightsStartOptions {
  /** Pre-built score notes; when omitted, uses the generated C3/C5 pattern. */
  pattern?: ScorePatternNote[];
  title?: string;
  midiMin?: number;
  midiMax?: number;
}

type Listener = (snap: FallingLightsSnapshot) => void;

export class FallingLightsEngine {
  private clock = new GameClock();
  private listeners = new Set<Listener>();
  private phase: FallingLightsPhase = "idle";
  private contentMode: FallingLightsContentMode = "generated";
  private title: string | null = null;
  private bpm = DEFAULT_BPM;
  private targets: FallingTarget[] = [];
  private score = emptySessionScore();
  private lastFlash: FallingLightsSnapshot["lastFlash"] = null;
  private raf = 0;
  private finishedScheduled = false;
  private midiMin = FALLING_LEFT_MIDI;
  private midiMax = FALLING_RIGHT_MIDI;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => this.listeners.delete(listener);
  }

  snapshot(nowPerf = performance.now()): FallingLightsSnapshot {
    const msPerBeat = 60_000 / this.bpm;
    const fallDurationMs = FALL_BEATS * msPerBeat;
    let countInBeat = 0;
    if (this.phase === "countdown" && this.clock.isRunning()) {
      const elapsed = this.clock.elapsed(nowPerf);
      countInBeat = Math.min(COUNT_IN_BEATS, Math.floor(elapsed / msPerBeat) + 1);
    }
    return {
      phase: this.phase,
      contentMode: this.contentMode,
      title: this.title,
      bpm: this.bpm,
      msPerBeat,
      fallDurationMs,
      countInBeats: COUNT_IN_BEATS,
      countInBeat,
      targets: this.targets,
      score: { ...this.score },
      lastFlash: this.lastFlash,
      homeKeys: { left: FALLING_LEFT_MIDI, right: FALLING_RIGHT_MIDI },
      midiMin: this.midiMin,
      midiMax: this.midiMax,
    };
  }

  start(bpm = DEFAULT_BPM, opts?: FallingLightsStartOptions): void {
    this.stopLoop();
    this.bpm = Math.min(200, Math.max(40, bpm));
    const msPerBeat = 60_000 / this.bpm;
    const now = performance.now();
    this.clock.start(now);
    this.phase = "countdown";
    this.score = emptySessionScore();
    this.lastFlash = null;
    this.finishedScheduled = false;

    const playStartPerf = now + COUNT_IN_BEATS * msPerBeat;
    const scorePattern = opts?.pattern;
    if (scorePattern && scorePattern.length > 0) {
      this.contentMode = "score";
      this.title = opts?.title ?? null;
      this.midiMin = opts?.midiMin ?? Math.min(...scorePattern.map((n) => n.midi));
      this.midiMax = opts?.midiMax ?? Math.max(...scorePattern.map((n) => n.midi));
      this.targets = scorePattern.map((note, i) => ({
        id: `t-${i}-${note.midi}-${note.beat}`,
        lane: note.lane,
        midi: note.midi,
        staffIndex: note.staffIndex,
        durationBeats: note.duration,
        hitTimePerf: playStartPerf + note.beat * msPerBeat,
        judged: false,
      }));
    } else {
      this.contentMode = "generated";
      this.title = null;
      // Zoom stage around home keys rather than the full 88.
      this.midiMin = FALLING_LEFT_MIDI - 5;
      this.midiMax = FALLING_RIGHT_MIDI + 5;
      const pattern = buildFallingLightsPattern(DEFAULT_PATTERN_BEATS);
      this.targets = pattern.map((note, i) => ({
        id: `t-${i}-${note.lane}-${note.beat}`,
        lane: note.lane,
        midi: note.midi,
        staffIndex: note.lane === "left" ? 1 : 0,
        durationBeats: note.duration,
        hitTimePerf: playStartPerf + note.beat * msPerBeat,
        judged: false,
      }));
    }
    this.score.total = this.targets.length;

    this.emit();
    this.loop();
  }

  stop(): void {
    this.stopLoop();
    this.clock.stop();
    this.phase = "idle";
    this.targets = [];
    this.score = emptySessionScore();
    this.lastFlash = null;
    this.finishedScheduled = false;
    this.emit();
  }

  /** MIDI or on-screen note-on. `midiTimestamp` optional (DOMHighRes from Web MIDI). */
  noteOn(midi: number, midiTimestamp?: number): void {
    if (this.phase !== "playing" && this.phase !== "countdown") return;

    const nowPerf = this.clock.toPerf(midiTimestamp);

    if (this.phase === "countdown") {
      this.phase = "playing";
    }

    if (this.contentMode === "generated") {
      const lane = laneForHomeMidi(midi);
      if (!lane) return;
      const candidate = this.targets
        .filter((t) => !t.judged && t.lane === lane)
        .map((t) => ({ t, delta: nowPerf - t.hitTimePerf }))
        .filter(({ delta }) => delta >= -GOOD_WINDOW_MS && delta <= GOOD_WINDOW_MS)
        .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))[0];
      if (!candidate) return;
      const grade = gradeTiming(candidate.delta);
      if (!grade) return;
      this.applyHit(candidate.t, grade, nowPerf);
      return;
    }

    // Score mode: match by pitch.
    const candidate = this.targets
      .filter((t) => !t.judged && t.midi === midi)
      .map((t) => ({ t, delta: nowPerf - t.hitTimePerf }))
      .filter(({ delta }) => delta >= -GOOD_WINDOW_MS && delta <= GOOD_WINDOW_MS)
      .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))[0];

    if (!candidate) return;

    const grade = gradeTiming(candidate.delta);
    if (!grade) return;

    this.applyHit(candidate.t, grade, nowPerf);
  }

  private applyHit(target: FallingTarget, grade: JudgmentGrade, atPerf: number): void {
    if (target.judged) return;
    target.judged = true;
    target.judgedAtPerf = atPerf;
    target.result = grade;
    this.score.hits += 1;
    if (grade === "perfect") this.score.perfect += 1;
    else this.score.good += 1;
    this.score.combo += 1;
    this.score.maxCombo = Math.max(this.score.maxCombo, this.score.combo);
    this.lastFlash = { lane: target.lane, midi: target.midi, grade, atPerf };
    this.emit();
    this.maybeFinish(atPerf);
  }

  private applyMiss(target: FallingTarget, atPerf: number): void {
    if (target.judged) return;
    target.judged = true;
    target.judgedAtPerf = atPerf;
    target.result = "miss";
    this.score.miss += 1;
    this.score.combo = 0;
    this.lastFlash = { lane: target.lane, midi: target.midi, grade: "miss", atPerf };
    this.emit();
    this.maybeFinish(atPerf);
  }

  private maybeFinish(nowPerf: number): void {
    if (this.finishedScheduled) return;
    if (!this.targets.every((t) => t.judged)) return;
    this.finishedScheduled = true;
    // Brief pause so the last flash is visible
    window.setTimeout(() => {
      if (this.phase !== "playing") return;
      this.phase = "finished";
      this.clock.stop();
      this.stopLoop();
      this.emit(nowPerf);
    }, 400);
  }

  private loop = (): void => {
    const now = performance.now();

    if (this.phase === "countdown") {
      const msPerBeat = 60_000 / this.bpm;
      if (this.clock.elapsed(now) >= COUNT_IN_BEATS * msPerBeat) {
        this.phase = "playing";
      }
      this.emit(now);
    } else if (this.phase === "playing") {
      for (const t of this.targets) {
        if (t.judged) continue;
        const delta = now - t.hitTimePerf;
        if (isPastMiss(delta)) {
          this.applyMiss(t, now);
        }
      }
      this.emit(now);
    }

    if (this.phase === "countdown" || this.phase === "playing") {
      this.raf = requestAnimationFrame(this.loop);
    }
  };

  private stopLoop(): void {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private emit(nowPerf = performance.now()): void {
    const snap = this.snapshot(nowPerf);
    for (const listener of this.listeners) listener(snap);
  }
}

function laneForHomeMidi(midi: number): GameLane | null {
  if (midi === FALLING_LEFT_MIDI) return "left";
  if (midi === FALLING_RIGHT_MIDI) return "right";
  return null;
}
