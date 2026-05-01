/**
 * Metadata generator — produces title, ranked keywords, and alt text.
 *
 *   Title:    60–70 chars, leads with 2–3 highest commercial-intent terms.
 *   Keywords: 25–49 ranked across 4 tiers:
 *               t1 — most specific commercial intent  (first 5)
 *               t2 — style / mood / use case          (next 10)
 *               t3 — related concepts                 (next ~20)
 *               t4 — broad category                   (last ~10)
 *   Alt text: one sentence describing the visual for accessibility + SEO.
 */

import type { Brief, Metadata } from "@/types/schema";
import { nicheById } from "@/data/niches";

const UTILITY_TOKENS_TITLE = ["copy space", "background"]; // always first if applicable
const STYLE_MOOD_VOCAB = [
  "macro",
  "minimal",
  "editorial",
  "ambient realism",
  "moody",
  "luxury",
  "wellness",
  "concept",
  "rustic",
  "artisan",
  "lifestyle",
  "professional",
  "corporate",
  "natural",
  "tactile",
];

export function generateMetadata(brief: Brief): Metadata {
  const niche = nicheById(brief.nicheId);

  /* ----- Tier 1: most specific commercial intent ----- */
  const t1: string[] = [];
  // Subject's primary noun(s)
  for (const w of extractNouns(brief.subject)) t1.push(w);
  // Utility tokens implied by composition
  if (brief.copySpace.percent >= 30) {
    t1.push("copy space");
    if (brief.copySpace.percent >= 50) t1.push("negative space");
  }
  // Niche-specific evergreens (first few)
  if (niche) for (const k of niche.evergreenKeywords.slice(0, 4)) t1.push(k);

  /* ----- Tier 2: style + mood + use case ----- */
  const t2: string[] = [];
  for (const tok of STYLE_MOOD_VOCAB) {
    if (brief.style.toLowerCase().includes(tok) || brief.mood.toLowerCase().includes(tok)) {
      t2.push(tok);
    }
  }
  if (brief.outputType === "photo") t2.push("photography");
  if (brief.outputType === "vector") t2.push("vector illustration");
  if (brief.outputType === "pattern") t2.push("seamless pattern");
  if (brief.outputType === "3d") t2.push("3d render");
  if (brief.outputType === "illustration") t2.push("illustration");

  /* ----- Tier 3: related concepts (palette, composition, niche) ----- */
  const t3: string[] = [];
  for (const colour of brief.palette.slice(0, 3)) t3.push(colour);
  if (niche) for (const k of niche.evergreenKeywords.slice(4)) t3.push(k);
  if (brief.enhancers.kelvin) t3.push("natural light");

  /* ----- Tier 4: broad category ----- */
  const t4: string[] = [];
  if (niche?.category === "still-life") t4.push("still life");
  if (niche?.category === "background") t4.push("background", "wallpaper", "texture");
  if (niche?.category === "concept") t4.push("conceptual");
  t4.push("design", "creative", "modern");

  // Dedupe across tiers — earlier tiers win.
  const seen = new Set<string>();
  const dedupe = (arr: string[]) => arr.filter((k) => {
    const key = k.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const tiers = {
    t1_specific: dedupe(t1).slice(0, 5),
    t2_styleMood: dedupe(t2).slice(0, 10),
    t3_related: dedupe(t3).slice(0, 20),
    t4_broad: dedupe(t4).slice(0, 10),
  };

  const keywords = [...tiers.t1_specific, ...tiers.t2_styleMood, ...tiers.t3_related, ...tiers.t4_broad].slice(0, 49);

  /* ----- Title (60–70 chars target) ----- */
  const title = buildTitle(brief, tiers.t1_specific, tiers.t2_styleMood);

  /* ----- Alt text ----- */
  const altText = buildAltText(brief);

  return { title, keywords, altText, tiers };
}

function buildTitle(brief: Brief, t1: ReadonlyArray<string>, t2: ReadonlyArray<string>): string {
  const lead = capitalize(brief.subject.split(",")[0] ?? brief.subject).trim();
  const style = t2.slice(0, 1);
  const niche = (t1.find((k) => !UTILITY_TOKENS_TITLE.includes(k) && !lead.toLowerCase().includes(k)) ?? "").trim();

  // Utility token is resolved from the brief itself, not the keyword tier —
  // this guarantees it is present whenever copySpace qualifies, regardless of
  // how many specific subject nouns ate up the first-five tier.
  const utility: string[] = [];
  if (brief.copySpace.percent >= 30) utility.push("copy space");

  const parts = [lead, niche, ...utility, ...style].filter(Boolean);
  let title = parts.join(" ").replace(/\s+/g, " ").trim();
  if (title.length < 50 && brief.mood) title = `${title} ${brief.mood}`.trim();
  if (title.length > 70) title = title.slice(0, 67).replace(/[ ,;]+$/, "") + "…";
  return title;
}

function buildAltText(brief: Brief): string {
  const ar =
    brief.copySpace.percent >= 30
      ? ` with ${brief.copySpace.percent}% copy space ${brief.copySpace.position.replace("-", " ")}`
      : "";
  const palette = brief.palette.length ? `, ${brief.palette.slice(0, 2).join(" and ")} palette` : "";
  return `${capitalize(brief.subject)}${palette}${ar}.`;
}

function capitalize(s: string): string {
  return s.length === 0 ? s : s[0]!.toUpperCase() + s.slice(1);
}

/** Naive noun extraction — no NLP, just stop-word filtering. Good enough for keywords. */
function extractNouns(text: string): string[] {
  const STOP = new Set([
    "the", "a", "an", "of", "with", "and", "on", "in", "at", "for", "to", "from", "by",
    "single", "soft", "warm", "cool", "deep", "bright", "dark", "light", "this", "that",
    "is", "are", "was", "were", "be", "been", "being",
  ]);
  return text
    .toLowerCase()
    .split(/[\s,;.]+/)
    .map((w) => w.replace(/[^a-z]/g, ""))
    .filter((w) => w.length > 2 && !STOP.has(w));
}
