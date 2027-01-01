// The course pages. The shared teaching engine (src/teach) is a copy and is never changed here; globals.css already gives coral and teal TEXT its
// readable tones on every page of this site (scripts/health-gate.mjs). "teach" is how the Hangul pad finds the answer fields.
import { HangulPad } from "./HangulPad";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <><div className="teach">{children}</div><HangulPad /></>;
}
