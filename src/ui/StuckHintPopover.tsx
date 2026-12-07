import { midiToName } from "../midi/types";
import type { ExpectedByStaff } from "../practice/feedbackEngine";

interface StuckHintPopoverProps {
  expectedByStaff: ExpectedByStaff;
}

function formatNames(midis: number[]): string {
  if (midis.length === 0) return "—";
  return midis.map((n) => midiToName(n)).join(" + ");
}

export function StuckHintPopover({ expectedByStaff }: StuckHintPopoverProps) {
  return (
    <div className="stuck-hint-popover" role="status" aria-live="polite">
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
