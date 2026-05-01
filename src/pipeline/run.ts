/**
 * Top-level pipeline runner — composes every stage into one call.
 */

import type { Brief, Output } from "@/types/schema";
import { engineById } from "@/data/engines";
import { compose, format } from "./compose";
import { checkCompliance } from "./compliance";
import { generateMetadata } from "./metadata";
import { checkNorthStar } from "./northstar";
import { buildExports, buildIptc, postPipeline, resolutionAdvice } from "./export";

export interface RunInput {
  readonly brief: Brief;
  readonly filename?: string;
  readonly recentTitles?: ReadonlyArray<string>;
  readonly manualNorthStar?: { q1?: boolean | null; q3?: boolean | null; q4?: boolean | null };
}

export function run({ brief, filename, recentTitles, manualNorthStar }: RunInput): Output {
  const engine = engineById(brief.engineId);
  if (!engine) throw new Error(`Unknown engine: ${brief.engineId}`);

  const composed = compose(brief);
  const enginePrompt = format(brief, composed);
  const metadata = generateMetadata(brief);
  const compliance = checkCompliance({ brief, metadata });
  const northStar = checkNorthStar({
    brief,
    metadata,
    ...(manualNorthStar ? { manual: manualNorthStar } : {}),
    ...(recentTitles ? { recentTitles } : {}),
  });

  const safeFilename = filename ?? defaultFilename(brief);
  const exports = buildExports(safeFilename, metadata, brief);
  const iptc = buildIptc(metadata, brief);
  const post = postPipeline(brief);
  const resolution = resolutionAdvice(brief);

  return {
    brief,
    engine,
    composed,
    enginePrompt,
    compliance,
    northStar,
    metadata,
    exports,
    iptc,
    postPipeline: post,
    resolution,
  };
}

function defaultFilename(brief: Brief): string {
  const slug = brief.subject
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "stockwright"}.jpg`;
}
