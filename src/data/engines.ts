/**
 * Engine catalog. Each engine knows what it's *good at*, what to *avoid*, and
 * how to format a composed Brief into its native prompt syntax.
 *
 * Routing logic lives in pipeline/route.ts and consults this catalog.
 */

import type { Brief, ComposedLayers, Engine } from "@/types/schema";

const joinNonEmpty = (parts: ReadonlyArray<string>, sep = ", "): string =>
  parts.filter((p) => p.trim().length > 0).join(sep);

/* --------------------------------------------------------------------------
 * Formatters — pure (Brief, ComposedLayers) → string
 * -------------------------------------------------------------------------- */

function fmtMidjourney(brief: Brief, c: ComposedLayers): string {
  const body = joinNonEmpty([c.l1_outputDeclaration, c.l2_subject, c.l3_style, c.l4_palette, c.l5_technical, c.l6_composition, c.l7_quality]);
  const flags: string[] = [aspectFor(brief), "--s 250"];
  if (c.l8_negatives) flags.push(`--no ${cleanNegatives(brief.negatives).join(", ")}`);
  return `${body} ${flags.join(" ")}`;
}

function fmtMidjourneyTile(brief: Brief, c: ComposedLayers): string {
  const body = joinNonEmpty([c.l1_outputDeclaration, c.l2_subject, c.l3_style, c.l4_palette, c.l6_composition, c.l7_quality]);
  return `${body} --tile ${aspectFor(brief)} --s 250`;
}

function fmtFlux(brief: Brief, c: ComposedLayers): string {
  // Flux 2 Max: dense descriptive prose, photo-grade.
  const open = `${c.l1_outputDeclaration}: ${c.l2_subject}`;
  const detail = joinNonEmpty([c.l3_style, c.l4_palette, c.l5_technical, c.l6_composition]);
  const quality = c.l7_quality ? `Quality: ${c.l7_quality}.` : "";
  const negative = brief.negatives.length ? `Negative: ${cleanNegatives(brief.negatives).join(", ")}.` : "";
  return [open, detail ? `${detail}.` : "", quality, `Aspect ratio ${aspectFor(brief, true)}.`, negative].filter(Boolean).join(" ");
}

function fmtNanoBanana(brief: Brief, c: ComposedLayers): string {
  // Nano Banana Pro (Gemini): atmospheric/editorial, prefers natural language.
  const sentences: string[] = [];
  sentences.push(`${capitalize(c.l1_outputDeclaration)}: ${c.l2_subject}.`);
  if (c.l3_style) sentences.push(`Style: ${c.l3_style}.`);
  if (c.l4_palette) sentences.push(`Palette: ${c.l4_palette}.`);
  if (c.l5_technical) sentences.push(`Technical: ${c.l5_technical}.`);
  if (c.l6_composition) sentences.push(`Composition: ${c.l6_composition}.`);
  if (c.l7_quality) sentences.push(`${c.l7_quality}.`);
  if (brief.negatives.length) sentences.push(`Avoid: ${cleanNegatives(brief.negatives).join(", ")}.`);
  return sentences.join(" ");
}

function fmtRecraft(brief: Brief, c: ComposedLayers): string {
  // Recraft V4: vector-first. Keep it crisp and geometric.
  const body = joinNonEmpty([c.l1_outputDeclaration, c.l2_subject, c.l3_style, c.l4_palette, c.l6_composition, "flat 2D, clean paths, no gradients, no raster effects"]);
  const negative = brief.negatives.length ? ` Negative: ${cleanNegatives(brief.negatives).join(", ")}.` : "";
  return `${body}.${negative}`;
}

function fmtIdeogram(brief: Brief, c: ComposedLayers): string {
  const hasText = /["“”].+?["“”]/.test(brief.subject);
  const prefix = hasText ? "Typography illustration. " : "";
  return joinNonEmpty([prefix + c.l1_outputDeclaration, c.l2_subject, c.l3_style, c.l4_palette, c.l6_composition, c.l7_quality, brief.negatives.length ? `avoid ${cleanNegatives(brief.negatives).join(", ")}` : ""]);
}

function fmtGptImage(brief: Brief, c: ComposedLayers): string {
  // GPT Image 2: well-formed paragraph with embedded text instructions.
  const open = `Create ${c.l1_outputDeclaration}: ${c.l2_subject}.`;
  const detail = joinNonEmpty([c.l3_style, c.l4_palette, c.l5_technical], ". ");
  const composition = c.l6_composition ? ` Composition: ${c.l6_composition}.` : "";
  const quality = c.l7_quality ? ` ${c.l7_quality}.` : "";
  const negative = brief.negatives.length ? ` Do not include: ${cleanNegatives(brief.negatives).join(", ")}.` : "";
  return `${open} ${detail}.${composition}${quality}${negative}`;
}

function fmtLeonardo(brief: Brief, c: ComposedLayers): string {
  return [c.l1_outputDeclaration, c.l2_subject, c.l3_style, c.l4_palette, c.l5_technical, c.l6_composition, c.l7_quality]
    .filter(Boolean)
    .map((s) => `${capitalize(s)}.`)
    .join(" ") + (brief.negatives.length ? ` Avoid: ${cleanNegatives(brief.negatives).join(", ")}.` : "");
}

function fmtSdxl(brief: Brief, c: ComposedLayers): string {
  const tags: string[] = [];
  pushW(tags, c.l1_outputDeclaration, 1.1);
  pushW(tags, c.l2_subject, 1.2);
  pushW(tags, c.l3_style, 1.1);
  pushW(tags, c.l4_palette, 1.0);
  pushW(tags, c.l5_technical, 1.0);
  pushW(tags, c.l6_composition, 1.0);
  pushW(tags, c.l7_quality, 0.9);
  const positive = tags.filter(Boolean).join(", ");
  const negative = brief.negatives.length ? `\nNegative prompt: ${cleanNegatives(brief.negatives).join(", ")}` : "";
  return `${positive}${negative}`;
}

/* --------------------------------------------------------------------------
 * Catalog
 * -------------------------------------------------------------------------- */

export const ENGINES: ReadonlyArray<Engine> = [
  {
    id: "recraft-v4",
    name: "Recraft V4",
    vendor: "Recraft",
    bestFor: ["vector", "logo"],
    strengths: ["the only engine producing true SVG output", "crisp vector paths", "icon work"],
    avoid: ["photo realism", "text inside complex scenes"],
    qualityTriggers: ["flat 2D", "clean paths", "no gradients"],
    format: fmtRecraft,
  },
  {
    id: "midjourney-v8",
    name: "Midjourney V8",
    vendor: "Midjourney",
    bestFor: ["illustration", "3d"],
    strengths: ["distinctive aesthetic", "atmospheric quality", "stylized art"],
    avoid: ["legible text in image (~30% accuracy)", "logos"],
    qualityTriggers: ["highly detailed", "cinematic lighting", "--q 2 --stylize 750"],
    format: fmtMidjourney,
  },
  {
    id: "midjourney-v8-tile",
    name: "Midjourney V8 (--tile)",
    vendor: "Midjourney",
    bestFor: ["pattern"],
    strengths: ["seamlessly tiling patterns", "natural texture loops"],
    avoid: ["non-pattern subjects", "anything needing edge detail"],
    qualityTriggers: ["seamless", "tileable", "repeating"],
    format: fmtMidjourneyTile,
  },
  {
    id: "flux-2-max",
    name: "Flux 2 Max",
    vendor: "Black Forest Labs",
    bestFor: ["photo"],
    strengths: ["maximum photorealism", "skin/material fidelity", "8K detail"],
    avoid: ["heavily stylized illustration", "flat vector"],
    qualityTriggers: ["8K", "shot on Phase One", "ultra-detailed"],
    format: fmtFlux,
  },
  {
    id: "nano-banana-pro",
    name: "Nano Banana Pro",
    vendor: "Google (Gemini)",
    bestFor: ["photo", "illustration"],
    strengths: ["atmospheric editorial", "ambient realism", "soft natural light"],
    avoid: ["hard graphic shapes", "logos"],
    qualityTriggers: ["editorial quality", "ambient realism", "lived-in"],
    format: fmtNanoBanana,
  },
  {
    id: "gpt-image-2",
    name: "GPT Image 2",
    vendor: "OpenAI",
    bestFor: ["infographic", "ui-mockup"],
    strengths: ["legible text in image", "UI mockups", "instruction following"],
    avoid: ["heavily stylized art", "vector output"],
    qualityTriggers: ["award-winning design", "highly detailed", "professional"],
    format: fmtGptImage,
  },
  {
    id: "ideogram-3",
    name: "Ideogram 3.0",
    vendor: "Ideogram",
    bestFor: ["logo", "infographic"],
    strengths: ["typography", "clean text rendering", "logo work"],
    avoid: ["complex photo realism"],
    qualityTriggers: ["clean typography", "centered", "high contrast"],
    format: fmtIdeogram,
  },
  {
    id: "leonardo",
    name: "Leonardo",
    vendor: "Leonardo.ai",
    bestFor: ["illustration", "photo"],
    strengths: ["natural-language friendly", "balanced output"],
    avoid: ["highly technical compositions"],
    qualityTriggers: ["highly detailed", "professional"],
    format: fmtLeonardo,
  },
  {
    id: "sdxl",
    name: "SDXL",
    vendor: "Stability AI",
    bestFor: ["illustration", "photo"],
    strengths: ["weighted tag control", "ControlNet support", "open weights"],
    avoid: ["legible text", "single-shot perfection"],
    qualityTriggers: ["masterpiece", "best quality", "highres"],
    format: fmtSdxl,
  },
];

const ENGINE_BY_ID = new Map(ENGINES.map((e) => [e.id, e]));

export function engineById(id: string): Engine | undefined {
  return ENGINE_BY_ID.get(id as Engine["id"]);
}

/* --------------------------------------------------------------------------
 * Helpers
 * -------------------------------------------------------------------------- */

function aspectFor(_brief: Brief, longForm = false): string {
  // For now, default 1:1 unless the brief encodes a different ratio in notes.
  // (The wizard will set this explicitly in v1.1.)
  return longForm ? "1:1" : "--ar 1:1";
}

function cleanNegatives(neg: ReadonlyArray<string>): ReadonlyArray<string> {
  const base = ["no text", "no watermarks", "no humans", "no faces", "no brand logos"];
  const merged = new Set<string>([...neg, ...base].map((s) => s.toLowerCase().trim()).filter(Boolean));
  return [...merged];
}

function pushW(out: string[], term: string, weight: number): void {
  if (!term) return;
  out.push(weight === 1 ? term : `(${term}:${weight.toFixed(1)})`);
}

function capitalize(s: string): string {
  return s.length === 0 ? s : s[0]!.toUpperCase() + s.slice(1);
}
