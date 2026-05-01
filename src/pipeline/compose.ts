/**
 * Stage: compose() — turns a Brief into the 8-layer prompt structure.
 *
 *   L1  Output type declaration   →  first words set the rendering mode
 *   L2  Subject + concept         →  specificity, not vagueness
 *   L3  Style + aesthetic         →  "risograph print", "Bauhaus editorial"
 *   L4  Color palette + mood      →  named colors, not "warm colors"
 *   L5  Technical specs           →  Kelvin/aperture/focal for photo
 *   L6  Composition + layout      →  copy space declaration
 *   L7  Quality triggers          →  engine-specific
 *   L8  Negative exclusions       →  "no text, no humans, no brand logos"
 */

import type { Brief, ComposedLayers } from "@/types/schema";
import { engineById } from "@/data/engines";

export function compose(brief: Brief): ComposedLayers {
  const engine = engineById(brief.engineId);

  const l1 = brief.outputType === "vector"
    ? "Flat vector illustration"
    : brief.outputType === "photo"
      ? "Photorealistic editorial photograph"
      : brief.outputType === "pattern"
        ? "Seamless repeating pattern"
        : brief.outputType === "3d"
          ? "Soft 3D render"
          : brief.outputType === "logo"
            ? "Professional logo design"
            : brief.outputType === "infographic"
              ? "Editorial infographic"
              : brief.outputType === "ui-mockup"
                ? "UI mockup"
                : "Editorial illustration";

  const l2 = brief.subject.trim();

  const l3 = [brief.style, brief.mood].filter(Boolean).join(", ");

  const l4 = brief.palette.length
    ? `palette of ${brief.palette.join(", ")}`
    : "";

  const l5 = composeTechnical(brief);

  const l6 = composeComposition(brief);

  const l7 = engine ? engine.qualityTriggers.join(", ") : "highly detailed, professional";

  const l8 = brief.negatives.length
    ? brief.negatives.join(", ")
    : "no text, no humans, no brand logos";

  return {
    l1_outputDeclaration: l1,
    l2_subject: l2,
    l3_style: l3,
    l4_palette: l4,
    l5_technical: l5,
    l6_composition: l6,
    l7_quality: l7,
    l8_negatives: l8,
  };
}

function composeTechnical(brief: Brief): string {
  const parts: string[] = [];

  if (brief.outputType === "photo") {
    if (brief.enhancers.focalLength) parts.push(brief.enhancers.focalLength);
    if (brief.enhancers.aperture) parts.push(brief.enhancers.aperture);
    if (brief.enhancers.kelvin) parts.push(`${brief.enhancers.kelvin}K`);
  }

  if (brief.enhancers.subsurfaceScattering) parts.push("subsurface scattering");
  if (brief.enhancers.fresnelRim) parts.push("Fresnel rim highlight");
  if (brief.enhancers.anisotropicHighlight) parts.push("anisotropic streak highlight");
  if (brief.enhancers.halation) parts.push("soft halation on highlights");
  if (brief.enhancers.peripheralVignetting) parts.push("subtle peripheral vignetting");
  if (brief.enhancers.chromaticAberration) parts.push("faint chromatic aberration on edges");
  if (brief.enhancers.microGrain) parts.push("fine analog film grain");
  if (brief.enhancers.causticLight) parts.push("faint caustic light pattern");

  return parts.join(", ");
}

function composeComposition(brief: Brief): string {
  const parts: string[] = [];
  if (brief.copySpace.percent > 0) {
    parts.push(`${brief.copySpace.percent}% negative space ${brief.copySpace.position}`);
  }
  if (brief.composition.trim()) parts.push(brief.composition.trim());
  return parts.join(", ");
}

/**
 * Final formatting step — applies the engine-specific formatter to produce
 * the prompt string actually sent to the model.
 */
export function format(brief: Brief, composed: ComposedLayers): string {
  const engine = engineById(brief.engineId);
  if (!engine) throw new Error(`Unknown engine: ${brief.engineId}`);
  return engine.format(brief, composed).replace(/\s+/g, " ").trim();
}
