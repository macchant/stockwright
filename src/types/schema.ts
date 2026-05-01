/**
 * stockwright — single source of truth for every type the pipeline uses.
 *
 * Every stage of the pipeline consumes a Brief and produces a strongly-typed
 * artifact. The Output bundle assembles all artifacts together for export.
 */

/* --------------------------------------------------------------------------
 * Output type & engine routing
 * -------------------------------------------------------------------------- */

export type OutputType =
  | "photo"
  | "vector"
  | "illustration"
  | "pattern"
  | "3d"
  | "infographic"
  | "logo"
  | "ui-mockup";

export type EngineId =
  | "recraft-v4"
  | "midjourney-v8"
  | "midjourney-v8-tile"
  | "flux-2-max"
  | "nano-banana-pro"
  | "gpt-image-2"
  | "ideogram-3"
  | "leonardo"
  | "sdxl";

export interface Engine {
  readonly id: EngineId;
  readonly name: string;
  readonly vendor: string;
  readonly bestFor: ReadonlyArray<OutputType>;
  readonly strengths: ReadonlyArray<string>;
  readonly avoid: ReadonlyArray<string>;
  /** A formatter that turns a composed Brief into the engine's prompt syntax. */
  readonly format: (brief: Brief, composed: ComposedLayers) => string;
  /** Quality-trigger phrases that consistently raise output quality on this engine. */
  readonly qualityTriggers: ReadonlyArray<string>;
}

/* --------------------------------------------------------------------------
 * Niches — pre-baked strategic templates
 * -------------------------------------------------------------------------- */

export type NichePriority = "priority" | "high" | "medium";

export interface Niche {
  readonly id: string;
  readonly name: string;
  readonly priority: NichePriority;
  readonly category: "still-life" | "concept" | "background" | "non-photo" | "video";
  readonly bestFor: ReadonlyArray<OutputType>;
  readonly suggestedEngines: ReadonlyArray<EngineId>;
  readonly outputDeclaration: string;
  readonly subjectExamples: ReadonlyArray<string>;
  readonly styleHint: string;
  readonly paletteHint: ReadonlyArray<string>;
  readonly technicalHint: string;
  readonly compositionHint: string;
  /** Evergreen high-value keywords that always belong in metadata for this niche. */
  readonly evergreenKeywords: ReadonlyArray<string>;
  readonly buyerNote: string;
}

/* --------------------------------------------------------------------------
 * The Brief — user input gathered through the wizard
 * -------------------------------------------------------------------------- */

export interface Brief {
  readonly nicheId: string;
  readonly outputType: OutputType;
  readonly engineId: EngineId;
  readonly subject: string;
  readonly style: string;
  readonly palette: ReadonlyArray<string>;
  readonly mood: string;
  readonly composition: string;
  readonly copySpace: { readonly percent: number; readonly position: CopyPosition };
  readonly enhancers: Enhancers;
  readonly negatives: ReadonlyArray<string>;
  readonly notes: string;
}

export type CopyPosition =
  | "upper-left"
  | "upper-right"
  | "upper-center"
  | "left"
  | "right"
  | "lower-left"
  | "lower-right"
  | "lower-center"
  | "center"
  | "perimeter";

/** Physics & optics enhancers — the senior-engineer differentiators. */
export interface Enhancers {
  readonly subsurfaceScattering: boolean;
  readonly fresnelRim: boolean;
  readonly anisotropicHighlight: boolean;
  readonly halation: boolean;
  readonly peripheralVignetting: boolean;
  readonly chromaticAberration: boolean;
  readonly microGrain: boolean;
  readonly causticLight: boolean;
  /** Color temperature in Kelvin — undefined for non-photo outputs. */
  readonly kelvin?: number;
  /** f-stop string like "f/2.8" — undefined when not applicable. */
  readonly aperture?: string;
  /** Focal length string like "85mm" — undefined when not applicable. */
  readonly focalLength?: string;
}

/* --------------------------------------------------------------------------
 * Composed prompt — the 8-layer architecture
 * -------------------------------------------------------------------------- */

export interface ComposedLayers {
  readonly l1_outputDeclaration: string;
  readonly l2_subject: string;
  readonly l3_style: string;
  readonly l4_palette: string;
  readonly l5_technical: string;
  readonly l6_composition: string;
  readonly l7_quality: string;
  readonly l8_negatives: string;
}

/* --------------------------------------------------------------------------
 * Compliance
 * -------------------------------------------------------------------------- */

export type ComplianceSeverity = "block" | "warn" | "info";

export interface ComplianceIssue {
  readonly severity: ComplianceSeverity;
  readonly category: "artist" | "brand" | "person" | "character" | "ip" | "ai-disclosure" | "spam";
  readonly term: string;
  readonly message: string;
  readonly remediation: string;
}

export interface ComplianceReport {
  readonly passed: boolean;
  readonly issues: ReadonlyArray<ComplianceIssue>;
}

/* --------------------------------------------------------------------------
 * The 5-Question North Star Test
 * -------------------------------------------------------------------------- */

export interface NorthStarReport {
  readonly q1_buyerNeed: NorthStarAnswer;
  readonly q2_copySpace: NorthStarAnswer;
  readonly q3_differentFromLast10: NorthStarAnswer;
  readonly q4_zoomInspection: NorthStarAnswer;
  readonly q5_metadata: NorthStarAnswer;
  readonly score: number;
  readonly verdict: "upload" | "fix" | "delete";
}

export interface NorthStarAnswer {
  /** null = user hasn't answered yet (manual question). */
  readonly value: boolean | null;
  readonly auto: boolean;
  readonly note: string;
}

/* --------------------------------------------------------------------------
 * Metadata
 * -------------------------------------------------------------------------- */

export interface Metadata {
  readonly title: string;
  readonly keywords: ReadonlyArray<string>;
  readonly altText: string;
  readonly tiers: {
    readonly t1_specific: ReadonlyArray<string>;
    readonly t2_styleMood: ReadonlyArray<string>;
    readonly t3_related: ReadonlyArray<string>;
    readonly t4_broad: ReadonlyArray<string>;
  };
}

/* --------------------------------------------------------------------------
 * Multi-platform export bundle
 * -------------------------------------------------------------------------- */

export interface PlatformExport {
  readonly platform: "adobe" | "freepik" | "pond5" | "creative-fabrica" | "shutterstock";
  readonly csvHeader: string;
  readonly csvRow: string;
}

export interface PostPipelineStep {
  readonly step: number;
  readonly name: string;
  readonly detail: string;
}

export interface ResolutionRecommendation {
  readonly source: string;
  readonly action: string;
  readonly notes: string;
}

/* --------------------------------------------------------------------------
 * The full Output bundle — what the export stage emits
 * -------------------------------------------------------------------------- */

export interface Output {
  readonly brief: Brief;
  readonly engine: Engine;
  readonly composed: ComposedLayers;
  readonly enginePrompt: string;
  readonly compliance: ComplianceReport;
  readonly northStar: NorthStarReport;
  readonly metadata: Metadata;
  readonly exports: ReadonlyArray<PlatformExport>;
  readonly iptc: string;
  readonly postPipeline: ReadonlyArray<PostPipelineStep>;
  readonly resolution: ResolutionRecommendation;
}
