/**
 * The 5-Question North Star Test — the gate every upload must pass.
 *
 *   Q1  Does this image serve a specific buyer's need?     (manual)
 *   Q2  Does it have clear copy space or utility zone?      (auto: ≥30% AND declared)
 *   Q3  Is it different from your last 10 uploads?          (auto if history available)
 *   Q4  Does it pass 100% zoom inspection?                  (manual — image not yet rendered)
 *   Q5  Have you written metadata a buyer would search?     (auto: title contains a utility keyword + first 5 keywords are commercial-intent)
 *
 * 4–5 YES → upload immediately
 * 3 YES   → fix failing questions, then upload
 * 0–2 YES → delete; don't waste the quota slot.
 */

import type { Brief, Metadata, NorthStarAnswer, NorthStarReport } from "@/types/schema";

const UTILITY_TOKENS = ["copy space", "negative space", "background", "mockup", "template", "isolated"];
const COMMERCIAL_TOKENS = [
  "macro",
  "editorial",
  "concept",
  "metaphor",
  "wellness",
  "luxury",
  "minimalist",
  "professional",
  "corporate",
  "lifestyle",
];

export interface NorthStarInput {
  readonly brief: Brief;
  readonly metadata: Metadata;
  /** Manual answers (the wizard asks the user). null = unanswered. */
  readonly manual?: {
    readonly q1?: boolean | null;
    readonly q3?: boolean | null;
    readonly q4?: boolean | null;
  };
  /** Recently-uploaded titles, if available. Enables auto-Q3. */
  readonly recentTitles?: ReadonlyArray<string>;
}

export function checkNorthStar(input: NorthStarInput): NorthStarReport {
  const q1 = answerManual(input.manual?.q1, "Pick a target buyer in your head — wellness blogger? finance editor? — before deciding.");

  const q2 = answerQ2(input);
  const q3 = answerQ3(input);
  const q4 = answerManual(input.manual?.q4, "Open the rendered image at 100%. Look for AI artefacts, pseudo-text, weird textures.");
  const q5 = answerQ5(input.metadata);

  const answers = [q1, q2, q3, q4, q5];
  const trues = answers.filter((a) => a.value === true).length;
  const verdict: NorthStarReport["verdict"] = trues >= 4 ? "upload" : trues >= 3 ? "fix" : "delete";

  return {
    q1_buyerNeed: q1,
    q2_copySpace: q2,
    q3_differentFromLast10: q3,
    q4_zoomInspection: q4,
    q5_metadata: q5,
    score: trues,
    verdict,
  };
}

/* --------------------------------------------------------------------------
 * Auto-checks
 * -------------------------------------------------------------------------- */

function answerQ2({ brief }: NorthStarInput): NorthStarAnswer {
  const declared = brief.copySpace.percent >= 30;
  return {
    value: declared,
    auto: true,
    note: declared
      ? `Copy space declared at ${brief.copySpace.percent}% (${brief.copySpace.position}).`
      : "No usable copy space declared. Microstock buyers need ≥30%.",
  };
}

function answerQ3({ brief, recentTitles }: NorthStarInput): NorthStarAnswer {
  if (!recentTitles || recentTitles.length === 0) {
    return {
      value: null,
      auto: false,
      note: "No upload history available. Confirm manually that this differs from your recent batch.",
    };
  }
  const subjectLower = brief.subject.toLowerCase();
  const overlap = recentTitles.filter((t) => similarity(t.toLowerCase(), subjectLower) > 0.5).length;
  const sufficientlyDifferent = overlap === 0;
  return {
    value: sufficientlyDifferent,
    auto: true,
    note: sufficientlyDifferent
      ? "Subject does not strongly overlap with your last 10 uploads."
      : `${overlap} recent title(s) overlap with this subject. Vary lighting/palette/composition before uploading.`,
  };
}

function answerQ5(metadata: Metadata): NorthStarAnswer {
  const titleLower = metadata.title.toLowerCase();
  const titleHasUtility = UTILITY_TOKENS.some((t) => titleLower.includes(t));
  const first5 = metadata.keywords.slice(0, 5).map((k) => k.toLowerCase());
  const hasCommercial = first5.some((k) => COMMERCIAL_TOKENS.some((c) => k.includes(c)));
  const passes = titleHasUtility && hasCommercial;
  return {
    value: passes,
    auto: true,
    note: passes
      ? "Title carries a utility token and the first five keywords carry commercial intent."
      : `Missing: ${[!titleHasUtility ? "utility token in title (e.g. 'copy space')" : null, !hasCommercial ? "commercial-intent keyword in first 5" : null].filter(Boolean).join("; ")}.`,
  };
}

function answerManual(value: boolean | null | undefined, hint: string): NorthStarAnswer {
  return {
    value: value ?? null,
    auto: false,
    note: hint,
  };
}

/** Cheap token-overlap similarity — good enough for "is the subject too similar?" */
function similarity(a: string, b: string): number {
  const tokensA = new Set(a.split(/\s+/).filter((w) => w.length > 3));
  const tokensB = new Set(b.split(/\s+/).filter((w) => w.length > 3));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let overlap = 0;
  for (const t of tokensA) if (tokensB.has(t)) overlap++;
  return overlap / Math.min(tokensA.size, tokensB.size);
}
