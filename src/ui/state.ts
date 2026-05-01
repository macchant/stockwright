/**
 * Wizard state — a single mutable store that the UI renders from.
 *
 * Kept deliberately small: the real *logic* lives in the pipeline.
 * This file owns only the draft Brief, the active step, and manual North Star
 * answers. Everything else is derived on demand by `run()`.
 */

import type { Brief, OutputType, EngineId, CopyPosition } from "@/types/schema";
import { NICHES, nicheById } from "@/data/niches";
import { routeForOutput } from "@/pipeline/route";

export type StepId = "niche" | "engine" | "brief" | "enhance" | "review";

export const STEPS: ReadonlyArray<{ id: StepId; label: string }> = [
  { id: "niche",   label: "Niche" },
  { id: "engine",  label: "Engine" },
  { id: "brief",   label: "Brief" },
  { id: "enhance", label: "Enhance" },
  { id: "review",  label: "Review" },
];

export interface ManualNorthStar {
  q1?: boolean | null;
  q3?: boolean | null;
  q4?: boolean | null;
}

export interface WizardState {
  step: StepId;
  brief: Brief;
  manual: ManualNorthStar;
  /** Cached recent titles for q3 (user-pasted, optional). */
  recentTitles: string[];
}

export function createDefaultState(): WizardState {
  const firstNiche = NICHES[0]!;
  const brief = briefFromNiche(firstNiche.id);
  return {
    step: "niche",
    brief,
    manual: { q1: null, q3: null, q4: null },
    recentTitles: [],
  };
}

/** Build a reasonable Brief from a niche id, ready for user tweaks. */
export function briefFromNiche(nicheId: string): Brief {
  const niche = nicheById(nicheId);
  if (!niche) throw new Error(`Unknown niche: ${nicheId}`);
  const outputType: OutputType = niche.bestFor[0] ?? "photo";
  const engineId: EngineId = niche.suggestedEngines[0] ?? routeForOutput(outputType).recommended.id;
  const firstSubject = niche.subjectExamples[0] ?? "";
  return {
    nicheId: niche.id,
    outputType,
    engineId,
    subject: firstSubject,
    style: niche.styleHint,
    palette: [...niche.paletteHint],
    mood: defaultMoodFor(niche.category),
    composition: niche.compositionHint,
    copySpace: { percent: 70, position: defaultCopyPositionFor(niche.category) },
    enhancers: defaultEnhancersFor(outputType),
    negatives: ["no text", "no watermarks", "no humans", "no faces", "no brand logos"],
    notes: niche.technicalHint,
  };
}

function defaultMoodFor(category: string): string {
  switch (category) {
    case "still-life": return "calm, editorial, tactile";
    case "concept":    return "clean, concept-forward, ambient";
    case "background": return "atmospheric, quiet, layered";
    case "non-photo":  return "crisp, graphic, balanced";
    case "video":      return "cinematic, lived-in";
    default:           return "editorial, ambient";
  }
}

function defaultCopyPositionFor(category: string): CopyPosition {
  switch (category) {
    case "background": return "center";
    case "still-life": return "upper-right";
    case "concept":    return "upper-center";
    default:           return "upper-right";
  }
}

function defaultEnhancersFor(output: OutputType): Brief["enhancers"] {
  if (output === "photo") {
    return {
      subsurfaceScattering: true,
      fresnelRim: false,
      anisotropicHighlight: false,
      halation: true,
      peripheralVignetting: true,
      chromaticAberration: false,
      microGrain: true,
      causticLight: false,
      kelvin: 4200,
      aperture: "f/2.8",
      focalLength: "85mm",
    };
  }
  return {
    subsurfaceScattering: false,
    fresnelRim: false,
    anisotropicHighlight: false,
    halation: false,
    peripheralVignetting: false,
    chromaticAberration: false,
    microGrain: false,
    causticLight: false,
  };
}

/**
 * Produce a new Brief with `patch` applied. Used by the UI to keep state
 * transitions explicit and immutable at the Brief level.
 */
export function patchBrief(brief: Brief, patch: Partial<Brief>): Brief {
  return { ...brief, ...patch };
}
