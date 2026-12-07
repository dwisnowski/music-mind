import { useEffect, useMemo, useRef, useState } from "react";
import { midiToName } from "../../midi/types";
import type { Hand, LoadedScore } from "../../score/types";
import { GOOD_WINDOW_MS } from "../judgment";
import { accuracyPercent } from "../types";
import {
  DEFAULT_BPM,
  FALL_BEATS,
  FLASH_MS,
  MIDDLE_C_MIDI,
} from "./constants";
import {
  FallingLightsEngine,
  type FallingLightsSnapshot,
  type FallingTarget,
} from "./engine";
import {
  hitTestKey,
  layoutKeys,
  visibleMidiRange,
  type KeyLayout,
} from "./keyLayout";
import { buildScoreFallingPattern } from "./scorePattern";

interface FallingLightsGameProps {
  engine: FallingLightsEngine;
  onExit: () => void;
  /** When set, Start uses this score as a piano-roll pattern. */
  score?: LoadedScore | null;
  hand?: Hand;
  startEventIndex?: number;
  initialBpm?: number;
}

type SpeedPercent = 25 | 50 | 75 | 100;
const SPEED_OPTIONS: SpeedPercent[] = [25, 50, 75, 100];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const LH_TOP = "#1a5fd4";
const LH_BOT = "#3aa0ff";
const RH_TOP = "#c2189a";
const RH_BOT = "#ff4fd8";

export function FallingLightsGame({
  engine,
  onExit,
  score = null,
  hand = "both",
  startEventIndex = 0,
  initialBpm = DEFAULT_BPM,
}: FallingLightsGameProps) {
  const [snap, setSnap] = useState<FallingLightsSnapshot>(() => engine.snapshot());
  const [bpm, setBpm] = useState(initialBpm);
  const [speedPct, setSpeedPct] = useState<SpeedPercent>(100);
  const [startError, setStartError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapRef = useRef(snap);
  const layoutRef = useRef<KeyLayout | null>(null);
  const keyboardTopRef = useRef(0);
  const keyboardBottomRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const lastFlashAtRef = useRef(0);

  const scorePattern = useMemo(() => {
    if (!score) return null;
    return buildScoreFallingPattern(score, hand, startEventIndex);
  }, [score, hand, startEventIndex]);

  const scoreDriven = scorePattern != null && scorePattern.notes.length > 0;

  useEffect(() => engine.subscribe((s) => {
    snapRef.current = s;
    setSnap(s);
  }), [engine]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;

    const draw = () => {
      const s = snapRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      const w = Math.max(1, Math.floor(cssW * dpr));
      const h = Math.max(1, Math.floor(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Near-black stage
      ctx.fillStyle = "#05070c";
      ctx.fillRect(0, 0, cssW, cssH);

      const keyboardH = Math.min(110, Math.max(72, cssH * 0.18));
      const judgeY = cssH - keyboardH;
      const spawnY = cssH * 0.04;
      keyboardTopRef.current = judgeY;
      keyboardBottomRef.current = cssH;

      const { lo, hi } = visibleMidiRange(s.midiMin, s.midiMax, 2);
      const x0 = cssW * 0.02;
      const x1 = cssW * 0.98;
      const layout = layoutKeys(lo, hi, x0, x1);
      layoutRef.current = layout;

      const pxPerBeat = (judgeY - spawnY) / FALL_BEATS;
      const now = s.renderNow;

      // Spawn particles when a new flash arrives (skip while paused so they don't pile up)
      if (
        s.phase !== "paused" &&
        s.lastFlash &&
        s.lastFlash.atPerf !== lastFlashAtRef.current
      ) {
        lastFlashAtRef.current = s.lastFlash.atPerf;
        spawnParticles(particlesRef.current, s, layout, judgeY);
      }

      // Lane guides (white key centers)
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (const k of layout.whites) {
        const cx = k.x + k.w / 2;
        ctx.beginPath();
        ctx.moveTo(cx, spawnY);
        ctx.lineTo(cx, judgeY);
        ctx.stroke();
      }

      // Lit keys from upcoming / in-window / flash
      const lit = collectLitKeys(s, now);

      // Bars (whites then blacks by sorting midi with blacks after whites of same area — draw all sorted by isBlack)
      const sorted = [...s.targets].sort((a, b) => {
        const aBlack = (a.midi % 12 + 12) % 12;
        const bBlack = (b.midi % 12 + 12) % 12;
        const aIsBlack = ![0, 2, 4, 5, 7, 9, 11].includes(aBlack);
        const bIsBlack = ![0, 2, 4, 5, 7, 9, 11].includes(bBlack);
        if (aIsBlack !== bIsBlack) return aIsBlack ? 1 : -1;
        return a.midi - b.midi;
      });

      if (
        s.phase === "countdown" ||
        s.phase === "playing" ||
        s.phase === "paused" ||
        s.phase === "finished"
      ) {
        for (const t of sorted) {
          drawBar(ctx, t, s, now, layout, spawnY, judgeY, pxPerBeat);
        }
      }

      drawKeyboard(ctx, layout, judgeY, cssH, lit, s, now);
      drawJudgmentLine(ctx, cssW, judgeY);
      if (s.phase !== "paused") {
        updateAndDrawParticles(ctx, particlesRef.current, now);
      }
      drawGradeText(ctx, s, now, layout, judgeY);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const layout = layoutRef.current;
      if (!layout) return;
      const midi = hitTestKey(x, y, layout, keyboardTopRef.current, keyboardBottomRef.current);
      if (midi == null) return;
      engine.noteOn(midi);
    };

    canvas.addEventListener("pointerdown", onPointer);
    return () => canvas.removeEventListener("pointerdown", onPointer);
  }, [engine]);

  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [fullscreen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

      if (e.key === "Escape" && fullscreen) {
        e.preventDefault();
        setFullscreen(false);
        return;
      }
      if (e.key === " " || e.code === "Space") {
        const phase = snapRef.current.phase;
        if (phase === "countdown" || phase === "playing" || phase === "paused") {
          e.preventDefault();
          engine.togglePause();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [engine, fullscreen]);

  const leftName = useMemo(() => midiToName(snap.homeKeys.left), [snap.homeKeys.left]);
  const rightName = useMemo(() => midiToName(snap.homeKeys.right), [snap.homeKeys.right]);
  const active =
    snap.phase === "countdown" || snap.phase === "playing" || snap.phase === "paused";
  const paused = snap.phase === "paused";
  const acc = accuracyPercent(snap.score);
  const displayTitle = scoreDriven
    ? (scorePattern?.title ?? score?.title ?? "Score")
    : "Falling Lights";

  const effectiveBpm = Math.min(200, Math.max(10, Math.round((bpm * speedPct) / 100)));

  const onStart = () => {
    setStartError(null);
    particlesRef.current = [];
    lastFlashAtRef.current = 0;
    if (score) {
      const built = scorePattern ?? buildScoreFallingPattern(score, hand, startEventIndex);
      if (built.notes.length === 0) {
        setStartError("No playable notes found in this score for the selected hands.");
        return;
      }
      engine.start(effectiveBpm, {
        pattern: built.notes,
        title: built.title,
        midiMin: built.midiMin,
        midiMax: built.midiMax,
      });
      return;
    }
    engine.start(effectiveBpm);
  };

  const bpmField = (
    <label className="field inline" title={`Play at ${speedPct}% → ${effectiveBpm} BPM`}>
      <span>BPM</span>
      <input
        type="number"
        min={40}
        max={200}
        value={bpm}
        disabled={active}
        onChange={(e) => setBpm(Math.min(200, Math.max(40, Number(e.target.value) || DEFAULT_BPM)))}
      />
    </label>
  );

  const speedToggle = (
    <div className="mode-group falling-lights-speed" role="group" aria-label="Playback speed">
      {SPEED_OPTIONS.map((pct) => (
        <button
          key={pct}
          type="button"
          className={`btn mode-seg${speedPct === pct ? " primary" : ""}`}
          disabled={active}
          aria-pressed={speedPct === pct}
          title={`Play at ${pct}% speed (${Math.round((bpm * pct) / 100)} BPM)`}
          onClick={() => setSpeedPct(pct)}
        >
          {pct}%
        </button>
      ))}
    </div>
  );

  const runControls =
    snap.phase === "idle" || snap.phase === "finished" ? (
      <button type="button" className="btn primary" onClick={onStart}>
        {snap.phase === "finished" ? "Play again" : "Start"}
      </button>
    ) : (
      <>
        <button
          type="button"
          className="btn"
          onClick={() => engine.togglePause()}
          title={paused ? "Resume (Space)" : "Pause (Space)"}
        >
          {paused ? "Resume" : "Pause"}
        </button>
        <button type="button" className="btn" onClick={() => engine.stop()}>
          Stop
        </button>
      </>
    );

  return (
    <div className={`falling-lights${fullscreen ? " falling-lights-fullscreen" : ""}`}>
      {fullscreen ? (
        <button
          type="button"
          className="btn falling-lights-fs-exit"
          onClick={() => setFullscreen(false)}
          title="Exit full screen (Esc)"
        >
          Exit full screen
        </button>
      ) : null}

      {!fullscreen ? (
        <div className="falling-lights-bar">
          <div className="falling-lights-titles">
            <h2>Falling Lights</h2>
            <p>
              {scoreDriven ? (
                <>
                  Play <strong>{displayTitle}</strong> — hit each falling bar as it reaches the keys.
                </>
              ) : (
                <>
                  Hit <strong className="lane-left">{leftName}</strong> (left) and{" "}
                  <strong className="lane-right">{rightName}</strong> (right) as bars reach the keys.
                </>
              )}
            </p>
          </div>
          <div className="falling-lights-actions">
            {bpmField}
            {speedToggle}
            {runControls}
            <button
              type="button"
              className="btn"
              onClick={() => setFullscreen(true)}
              title="Play full screen"
            >
              Full screen
            </button>
            <button type="button" className="btn ghost" onClick={onExit}>
              Exit
            </button>
          </div>
        </div>
      ) : (
        <div className="falling-lights-fs-actions" aria-label="Full screen controls">
          {bpmField}
          {speedToggle}
          {runControls}
        </div>
      )}

      <div className="falling-lights-stage">
        <canvas ref={canvasRef} className="falling-lights-canvas" aria-label="Falling Lights stage" />
        {snap.phase === "countdown" ? (
          <div className="falling-lights-overlay count" aria-live="polite">
            {snap.countInBeat}
          </div>
        ) : null}
        {paused ? (
          <div className="falling-lights-overlay idle" aria-live="polite">
            <p>Paused — press Resume or Space to continue.</p>
          </div>
        ) : null}
        {snap.phase === "idle" ? (
          <div className="falling-lights-overlay idle">
            <p>
              {startError
                ? startError
                : scoreDriven
                  ? "Connect MIDI (or tap the on-screen keys), then Start — bars fall onto the keys."
                  : "Connect MIDI (or tap C3 / C5), then Start — bars fall onto the keys."}
            </p>
          </div>
        ) : null}
        {snap.phase === "finished" ? (
          <div className="falling-lights-overlay results" role="status">
            <h3>Run complete</h3>
            <p className="falling-lights-acc">{acc}%</p>
            <ul>
              <li>Perfect {snap.score.perfect}</li>
              <li>Good {snap.score.good}</li>
              <li>Miss {snap.score.miss}</li>
              <li>Max combo {snap.score.maxCombo}</li>
            </ul>
          </div>
        ) : null}
      </div>

      <div className={`falling-lights-hud${fullscreen ? " falling-lights-hud-fs" : ""}`} aria-live="polite">
        <span>Hits {snap.score.hits}/{snap.score.total || "—"}</span>
        <span>Combo {snap.score.combo}</span>
        {scoreDriven ? (
          <span>{displayTitle}</span>
        ) : (
          <>
            <span className="lane-left">LH {leftName}</span>
            <span className="lane-right">RH {rightName}</span>
          </>
        )}
      </div>
    </div>
  );
}

function isBass(t: { staffIndex: number; lane: FallingTarget["lane"] }): boolean {
  return t.staffIndex >= 1 || t.lane === "left";
}

function handColors(bass: boolean): { top: string; bot: string } {
  return bass ? { top: LH_TOP, bot: LH_BOT } : { top: RH_TOP, bot: RH_BOT };
}

function collectLitKeys(s: FallingLightsSnapshot, now: number): Map<number, "upcoming" | "flash"> {
  const lit = new Map<number, "upcoming" | "flash">();
  if (s.lastFlash && now - s.lastFlash.atPerf < FLASH_MS) {
    lit.set(s.lastFlash.midi, "flash");
  }
  for (const t of s.targets) {
    const holdEnd = t.hitTimePerf + t.durationBeats * s.msPerBeat;
    const delta = now - t.hitTimePerf;
    // Approaching the line, or still crossing (held for bar duration).
    if (delta >= -GOOD_WINDOW_MS * 2 && now <= holdEnd) {
      if (!lit.has(t.midi)) lit.set(t.midi, "upcoming");
    }
  }
  return lit;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, Math.abs(h) / 2);
  const top = h >= 0 ? y : y + h;
  const height = Math.abs(h);
  ctx.beginPath();
  ctx.moveTo(x + radius, top);
  ctx.arcTo(x + w, top, x + w, top + height, radius);
  ctx.arcTo(x + w, top + height, x, top + height, radius);
  ctx.arcTo(x, top + height, x, top, radius);
  ctx.arcTo(x, top, x + w, top, radius);
  ctx.closePath();
}

function drawBar(
  ctx: CanvasRenderingContext2D,
  t: FallingTarget,
  s: FallingLightsSnapshot,
  now: number,
  layout: KeyLayout,
  spawnY: number,
  judgeY: number,
  pxPerBeat: number,
) {
  const geom = layout.keys.get(t.midi);
  if (!geom) return;

  // Keep falling after onset: bottom crosses the hit line at hitTimePerf;
  // top clears the line at hitTimePerf + duration (hold through the bar length).
  const yBottom = judgeY - ((t.hitTimePerf - now) / s.msPerBeat) * pxPerBeat;
  const barH = Math.max(8, t.durationBeats * pxPerBeat);
  const yTop = yBottom - barH;

  // Cull only once the entire bar has passed the judgment line into the keyboard.
  if (yBottom < spawnY - 40 || yTop >= judgeY) return;

  const scale = geom.isBlack ? 0.88 : 0.92;
  const w = geom.w * scale;
  const x = geom.x + (geom.w - w) / 2;
  const bass = isBass(t);
  const colors = handColors(bass);

  ctx.save();

  if (t.judged && t.result === "miss") {
    ctx.shadowColor = "rgba(120,120,120,0.5)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#6a6a6a";
  } else {
    ctx.shadowColor = colors.bot;
    ctx.shadowBlur = 18;
    const grad = ctx.createLinearGradient(x, yTop, x, yBottom);
    grad.addColorStop(0, colors.top);
    grad.addColorStop(1, colors.bot);
    ctx.fillStyle = grad;
  }

  roundedRect(ctx, x, yTop, w, barH, Math.min(6, w / 2));
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  roundedRect(ctx, x, yTop, w, barH, Math.min(6, w / 2));
  ctx.stroke();

  if (barH >= 28 && w >= 14 && !(t.judged && t.result === "miss")) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = `700 ${Math.min(13, Math.max(9, w * 0.55))}px DM Sans, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(midiToName(t.midi), x + w / 2, yBottom - barH * 0.28);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  ctx.restore();
}

function drawKeyboard(
  ctx: CanvasRenderingContext2D,
  layout: KeyLayout,
  judgeY: number,
  cssH: number,
  lit: Map<number, "upcoming" | "flash">,
  s: FallingLightsSnapshot,
  now: number,
) {
  const keyboardH = cssH - judgeY;
  const blackH = keyboardH * 0.6;

  for (const k of layout.whites) {
    const state = lit.get(k.midi);
    const isMiddleC = k.midi === MIDDLE_C_MIDI;
    let fill = "#c8c4bc";
    if (state === "flash") {
      const bass = s.lastFlash?.midi === k.midi
        ? (s.targets.find((t) => t.midi === k.midi)?.staffIndex ?? 0) >= 1
        : false;
      fill = bass ? LH_BOT : RH_BOT;
    } else if (state === "upcoming") {
      fill = isMiddleC ? "#f0d0d0" : "#e8e4dc";
    } else {
      // Middle C landmark (MIDI 60 / C4) — light red so orientation is clear.
      fill = isMiddleC ? "#f2b8b8" : "#f2f0ea";
    }
    ctx.fillStyle = fill;
    ctx.fillRect(k.x + 0.5, judgeY, k.w - 1, keyboardH);
    ctx.strokeStyle = isMiddleC && !state ? "rgba(180, 60, 60, 0.45)" : "rgba(0,0,0,0.2)";
    ctx.lineWidth = 1;
    ctx.strokeRect(k.x + 0.5, judgeY, k.w - 1, keyboardH);

    if (state === "upcoming") {
      const t = s.targets.find((x) => !x.judged && x.midi === k.midi);
      const bass = t ? isBass(t) : false;
      const c = handColors(bass).bot;
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(k.x + 0.5, judgeY, k.w - 1, keyboardH);
      ctx.globalAlpha = 1;
    }
    if (state === "flash") {
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.strokeRect(k.x + 1, judgeY + 1, k.w - 2, keyboardH - 2);
    }

    if (isMiddleC && !state) {
      ctx.fillStyle = "rgba(160, 50, 50, 0.75)";
      ctx.font = "600 10px DM Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("C4", k.x + k.w / 2, judgeY + keyboardH - 4);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    }
  }

  for (const k of layout.blacks) {
    const state = lit.get(k.midi);
    let fill = "#0d0d0d";
    if (state === "flash") {
      const t = s.targets.find((x) => x.midi === k.midi);
      fill = t && isBass(t) ? LH_BOT : RH_BOT;
    } else if (state === "upcoming") {
      fill = "#2a2a2a";
    } else {
      fill = "#1a1a1a";
    }
    ctx.fillStyle = fill;
    ctx.fillRect(k.x, judgeY, k.w, blackH);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.strokeRect(k.x, judgeY, k.w, blackH);

    if (state === "upcoming") {
      const t = s.targets.find((x) => !x.judged && x.midi === k.midi);
      const bass = t ? isBass(t) : false;
      ctx.fillStyle = handColors(bass).bot;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(k.x, judgeY, k.w, blackH);
      ctx.globalAlpha = 1;
    }
    if (state === "flash") {
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(k.x + 0.5, judgeY + 0.5, k.w - 1, blackH - 1);
    }
  }

  // Silence unused now for flash age (handled via lit)
  void now;
}

function drawJudgmentLine(ctx: CanvasRenderingContext2D, cssW: number, judgeY: number) {
  ctx.save();
  ctx.shadowColor = "rgba(255, 120, 200, 0.85)";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "rgba(255, 200, 120, 0.95)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cssW * 0.02, judgeY);
  ctx.lineTo(cssW * 0.98, judgeY);
  ctx.stroke();
  ctx.restore();
}

function spawnParticles(
  particles: Particle[],
  s: FallingLightsSnapshot,
  layout: KeyLayout,
  judgeY: number,
) {
  if (!s.lastFlash) return;
  const grade = s.lastFlash.grade;
  if (grade === "miss") return;

  const geom = layout.keys.get(s.lastFlash.midi);
  if (!geom) return;
  const cx = geom.x + geom.w / 2;
  const t = s.targets.find((x) => x.midi === s.lastFlash!.midi);
  const bass = t ? isBass(t) : s.lastFlash.lane === "left";
  const color =
    grade === "perfect" ? "#7dffb0" : grade === "good" ? "#ffe08a" : handColors(bass).bot;
  const count = grade === "perfect" ? 16 : 12;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: cx + (Math.random() - 0.5) * geom.w * 0.6,
      y: judgeY,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -1.5 - Math.random() * 3.2,
      life: 0,
      maxLife: 220 + Math.random() * 100,
      size: 1.5 + Math.random() * 1.5,
      color,
    });
  }
}

function updateAndDrawParticles(ctx: CanvasRenderingContext2D, particles: Particle[], now: number) {
  // `now` unused — particles advance per frame
  void now;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += 16.7;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawGradeText(
  ctx: CanvasRenderingContext2D,
  s: FallingLightsSnapshot,
  now: number,
  layout: KeyLayout,
  judgeY: number,
) {
  if (!s.lastFlash || now - s.lastFlash.atPerf >= FLASH_MS) return;
  const geom = layout.keys.get(s.lastFlash.midi);
  if (!geom) return;
  const x = geom.x + geom.w / 2;
  const age = now - s.lastFlash.atPerf;
  const a = 1 - age / FLASH_MS;
  const color =
    s.lastFlash.grade === "perfect"
      ? "#7dffb0"
      : s.lastFlash.grade === "good"
        ? "#ffe08a"
        : "#ff7a7a";
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  ctx.font = "700 14px DM Sans, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(s.lastFlash.grade.toUpperCase(), x, judgeY - 18);
  ctx.textAlign = "left";
  ctx.restore();
}
