const WHITE_PC = new Set([0, 2, 4, 5, 7, 9, 11]);

export function isWhiteMidi(midi: number): boolean {
  return WHITE_PC.has(((midi % 12) + 12) % 12);
}

export interface KeyGeom {
  midi: number;
  x: number;
  w: number;
  isBlack: boolean;
}

export interface KeyLayout {
  lo: number;
  hi: number;
  keys: Map<number, KeyGeom>;
  whites: KeyGeom[];
  blacks: KeyGeom[];
}

/** Expand [lo, hi] by pad semitones, then snap outward to white keys. */
export function visibleMidiRange(midiMin: number, midiMax: number, pad = 2): { lo: number; hi: number } {
  let lo = Math.max(0, midiMin - pad);
  let hi = Math.min(127, midiMax + pad);
  while (lo > 0 && !isWhiteMidi(lo)) lo -= 1;
  while (hi < 127 && !isWhiteMidi(hi)) hi += 1;
  if (lo > hi) {
    lo = Math.max(0, midiMin);
    hi = Math.min(127, midiMax);
  }
  return { lo, hi };
}

/**
 * Layout white-key columns across [x0, x1] for midis in [lo, hi];
 * black keys overlay at 64% white width (same idea as the dock keyboard).
 */
export function layoutKeys(lo: number, hi: number, x0: number, x1: number): KeyLayout {
  const whites: number[] = [];
  const blacks: number[] = [];
  for (let m = lo; m <= hi; m++) {
    if (isWhiteMidi(m)) whites.push(m);
    else blacks.push(m);
  }
  if (whites.length === 0) {
    whites.push(lo);
  }

  const usable = Math.max(1, x1 - x0);
  const whiteW = usable / whites.length;
  const keys = new Map<number, KeyGeom>();
  const whiteGeoms: KeyGeom[] = [];
  const blackGeoms: KeyGeom[] = [];

  whites.forEach((midi, i) => {
    const geom: KeyGeom = { midi, x: x0 + i * whiteW, w: whiteW, isBlack: false };
    keys.set(midi, geom);
    whiteGeoms.push(geom);
  });

  for (const midi of blacks) {
    const whitesBefore = whites.filter((w) => w < midi).length;
    const w = whiteW * 0.64;
    const x = x0 + whitesBefore * whiteW - w / 2;
    const geom: KeyGeom = { midi, x, w, isBlack: true };
    keys.set(midi, geom);
    blackGeoms.push(geom);
  }

  return { lo, hi, keys, whites: whiteGeoms, blacks: blackGeoms };
}

/** Prefer black keys when the point overlaps both a white and a black key. */
export function hitTestKey(
  px: number,
  py: number,
  layout: KeyLayout,
  keyboardTop: number,
  keyboardBottom: number,
): number | null {
  if (py < keyboardTop || py > keyboardBottom) return null;

  const blackH = (keyboardBottom - keyboardTop) * 0.6;
  for (const k of layout.blacks) {
    if (py <= keyboardTop + blackH && px >= k.x && px <= k.x + k.w) return k.midi;
  }
  for (const k of layout.whites) {
    if (px >= k.x && px <= k.x + k.w) return k.midi;
  }
  return null;
}
