/**
 * Export stage — produces platform-specific CSV rows + IPTC/XMP metadata,
 * and the post-generation pipeline guidance (Photoshop / Gigapixel steps).
 */

import type { Brief, Metadata, PlatformExport, PostPipelineStep, ResolutionRecommendation } from "@/types/schema";
import { PLATFORMS } from "@/data/platforms";

/* --------------------------------------------------------------------------
 * Platform CSV rows
 * -------------------------------------------------------------------------- */

export function buildExports(filename: string, metadata: Metadata, brief: Brief): ReadonlyArray<PlatformExport> {
  return PLATFORMS.map((p) => {
    const keywords = metadata.keywords.slice(0, p.maxKeywords).join(", ");
    const title = clip(metadata.title, p.maxTitleChars);
    let row: string;
    switch (p.id) {
      case "adobe":
        row = csvRow([filename, title, keywords, "1", ""]); // Category 1 = "Animals" placeholder; user picks.
        break;
      case "freepik":
        row = csvRow([filename, title, keywords, brief.subject]);
        break;
      case "pond5":
        row = csvRow([filename, title, metadata.altText, keywords]);
        break;
      case "creative-fabrica":
        row = csvRow([filename, title, metadata.altText, keywords]);
        break;
      case "shutterstock":
        row = csvRow([filename, title, keywords, "Backgrounds/Textures, Objects"]);
        break;
    }
    return {
      platform: p.id,
      csvHeader: csvRow(p.csvHeader),
      csvRow: row,
    };
  });
}

function csvRow(cells: ReadonlyArray<string>): string {
  return cells.map(csvEscape).join(",");
}

function csvEscape(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function clip(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, max - 1).trimEnd() + "…";
}

/* --------------------------------------------------------------------------
 * IPTC/XMP fragment
 * -------------------------------------------------------------------------- */

export function buildIptc(metadata: Metadata, brief: Brief): string {
  const kw = metadata.keywords.map((k) => `      <rdf:li>${xmlEscape(k)}</rdf:li>`).join("\n");
  return `<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/"
                     xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
                     xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">
      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlEscape(metadata.title)}</rdf:li></rdf:Alt></dc:title>
      <dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlEscape(metadata.altText)}</rdf:li></rdf:Alt></dc:description>
      <dc:subject><rdf:Bag>
${kw}
      </rdf:Bag></dc:subject>
      <photoshop:Category>${xmlEscape(brief.outputType)}</photoshop:Category>
      <xmpRights:Marked>True</xmpRights:Marked>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>`;
}

function xmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* --------------------------------------------------------------------------
 * Post-generation pipeline (Photoshop + upscale guidance)
 * -------------------------------------------------------------------------- */

export function postPipeline(brief: Brief): ReadonlyArray<PostPipelineStep> {
  const isPhoto = brief.outputType === "photo" || brief.outputType === "3d";
  const steps: PostPipelineStep[] = [
    { step: 1, name: "Generate at maximum native resolution", detail: "Save uncompressed PNG. Avoid JPEG until final export." },
  ];
  if (isPhoto) {
    steps.push(
      { step: 2, name: "DeNoise pass (Topaz DeNoise AI)", detail: "Only if background zones have unwanted grain. Preserve intentional subject grain." },
      { step: 3, name: "Gigapixel Pass 1 (Redefine, 2–3×, low strength)", detail: "Reconstructs detail; export 16-bit TIFF." },
      { step: 4, name: "Gigapixel Pass 2 (High Fidelity, 2×)", detail: "Final resolution boost. Export TIFF." },
      { step: 5, name: "Photoshop — Micro-Imperfection Stack", detail: "Add grain (1–2%), peripheral vignetting, optional chromatic aberration on edges, halation on highlights." },
    );
  } else {
    steps.push(
      { step: 2, name: "Upscale (Gigapixel or Upscayl)", detail: "Vector/illustration: target ≥6000px on long edge for stock approval." },
      { step: 3, name: "Cleanup pass", detail: "Remove stray paths, rasterised bits, AI artefacts. Vector: convert to SVG via Recraft or trace if needed." },
    );
  }
  steps.push({
    step: steps.length + 1,
    name: "Final export",
    detail: "JPEG quality 11, sRGB, max 45MB. Embed IPTC/XMP metadata before upload.",
  });
  return steps;
}

/* --------------------------------------------------------------------------
 * Resolution recommendation
 * -------------------------------------------------------------------------- */

export function resolutionAdvice(brief: Brief): ResolutionRecommendation {
  if (brief.outputType === "vector") {
    return {
      source: "Recraft V4 (true SVG)",
      action: "Export as SVG. No raster upscaling needed.",
      notes: "Verify path count is reasonable (<2000) and no embedded raster fragments before submit.",
    };
  }
  if (brief.outputType === "pattern") {
    return {
      source: "Midjourney V8 --tile",
      action: "Validate seamless tiling in a 3×3 grid preview. Export at 4K minimum.",
      notes: "Stock platforms reject patterns with visible seams. Always test the loop.",
    };
  }
  return {
    source: "2K third-party API ($0.05/image)",
    action: "Free Upscayl 2× → Photoshop micro-imperfection stack → upload at ~8 MP.",
    notes:
      "For hero images, add one Gigapixel Redefine 2× pass to reach 12–16 MP. Beats paying $0.24 for native 4K every time.",
  };
}
