/**
 * Engine routing — given an output type, recommend the right engine(s).
 *
 * The routing rules encode hard-won knowledge from the master engine table:
 *   - Vector / SVG → Recraft V4 (only true vector output)
 *   - Photorealism → Flux 2 Max
 *   - Atmospheric editorial → Nano Banana Pro
 *   - Illustration / art → Midjourney V8
 *   - Patterns / tiles → Midjourney V8 with --tile
 *   - Text in image → GPT Image 2 or Ideogram 3
 *   - Logo with text → Ideogram 3 or GPT Image 2
 *   - Logo icon only → Recraft V4
 *
 * Hard exclusion: never route a logo to Midjourney (~30% text accuracy).
 */

import type { EngineId, OutputType, Engine } from "@/types/schema";
import { ENGINES, engineById } from "@/data/engines";

export interface RouteResult {
  readonly recommended: Engine;
  readonly alternatives: ReadonlyArray<Engine>;
  readonly rationale: string;
}

const PRIMARY_ROUTING: Record<OutputType, EngineId> = {
  photo: "flux-2-max",
  vector: "recraft-v4",
  illustration: "midjourney-v8",
  pattern: "midjourney-v8-tile",
  "3d": "midjourney-v8",
  infographic: "gpt-image-2",
  logo: "ideogram-3",
  "ui-mockup": "gpt-image-2",
};

const RATIONALE: Record<OutputType, string> = {
  photo: "Flux 2 Max delivers maximum photorealism for editorial stills. Nano Banana Pro is preferred for atmospheric/ambient-realism scenes.",
  vector: "Recraft V4 is the only engine producing real SVG output. Other engines fake vectors with raster.",
  illustration: "Midjourney V8 has the strongest illustrative aesthetic. Avoid it for any logo/text work.",
  pattern: "Midjourney V8 with --tile is the only practical seamless-tiling generator.",
  "3d": "Midjourney V8 handles soft 3D claymation excellently. Nano Banana Pro is good for photoreal 3D.",
  infographic: "GPT Image 2 is the only engine that reliably renders legible labeled text in diagrams.",
  logo: "Ideogram 3 leads on typography. GPT Image 2 is a strong alternative. Never Midjourney.",
  "ui-mockup": "GPT Image 2 produces legible UI text — essential for mockups.",
};

export function routeForOutput(outputType: OutputType): RouteResult {
  const primaryId = PRIMARY_ROUTING[outputType];
  const recommended = engineById(primaryId);
  if (!recommended) {
    throw new Error(`Routing failed: primary engine ${primaryId} not found in catalog`);
  }
  const alternatives = ENGINES.filter(
    (e) => e.id !== primaryId && e.bestFor.includes(outputType)
  );
  return {
    recommended,
    alternatives,
    rationale: RATIONALE[outputType],
  };
}

/**
 * Compatibility check — surfaces explicit warnings when the user picks an
 * engine that the routing layer would not have suggested.
 */
export function checkCompat(outputType: OutputType, engineId: EngineId): string | null {
  const engine = engineById(engineId);
  if (!engine) return `Unknown engine: ${engineId}`;

  // Hard exclusion: no Midjourney for any logo.
  if (outputType === "logo" && (engineId === "midjourney-v8" || engineId === "midjourney-v8-tile")) {
    return "Midjourney has ~30% accuracy on legible text. Use Ideogram 3 or GPT Image 2 for logos.";
  }

  if (!engine.bestFor.includes(outputType)) {
    return `${engine.name} is not optimised for "${outputType}". Consider ${PRIMARY_ROUTING[outputType]} instead.`;
  }
  return null;
}
