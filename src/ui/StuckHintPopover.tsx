import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { midiToName } from "../midi/types";
import type { ExpectedByStaff } from "../practice/feedbackEngine";
import type { ScoreAnchorRect } from "./ScoreView";

interface StuckHintPopoverProps {
  expectedByStaff: ExpectedByStaff;
  /** Viewport rect of the current practice note / cursor. */
  anchorRect: ScoreAnchorRect | null;
}

function formatNames(midis: number[]): string {
  if (midis.length === 0) return "—";
  return midis.map((n) => midiToName(n)).join(" + ");
}

const MARGIN = 12;
const GAP = 10;

function placeNearAnchor(
  pop: DOMRect,
  anchor: ScoreAnchorRect,
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Prefer right of the note; fall back to left; then clamp into the viewport.
  let left = anchor.right + GAP;
  if (left + pop.width > vw - MARGIN) {
    left = anchor.left - GAP - pop.width;
  }
  left = Math.max(MARGIN, Math.min(left, vw - MARGIN - pop.width));

  let top = anchor.top + anchor.height / 2 - pop.height / 2;
  if (top < MARGIN) top = MARGIN;
  if (top + pop.height > vh - MARGIN) top = Math.max(MARGIN, vh - MARGIN - pop.height);

  return { top, left };
}

export function StuckHintPopover({ expectedByStaff, anchorRect }: StuckHintPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({
    visibility: "hidden",
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!anchorRect) {
      setStyle({
        top: "9.25rem",
        right: "max(1rem, env(safe-area-inset-right))",
        left: "auto",
        visibility: "visible",
      });
      return;
    }

    const place = () => {
      const pop = el.getBoundingClientRect();
      const { top, left } = placeNearAnchor(pop, anchorRect);
      setStyle({ top, left, right: "auto", visibility: "visible" });
    };

    place();
    // Re-measure after fonts/layout settle.
    const raf = requestAnimationFrame(place);
    return () => cancelAnimationFrame(raf);
  }, [anchorRect, expectedByStaff]);

  return (
    <div
      ref={ref}
      className="stuck-hint-popover"
      role="status"
      aria-live="polite"
      style={style}
    >
      <div className="stuck-hint-col">
        <span className="stuck-hint-label">Bass</span>
        <span className="stuck-hint-notes">{formatNames(expectedByStaff.bass)}</span>
      </div>
      <div className="stuck-hint-col">
        <span className="stuck-hint-label">Treble</span>
        <span className="stuck-hint-notes">{formatNames(expectedByStaff.treble)}</span>
      </div>
    </div>
  );
}
