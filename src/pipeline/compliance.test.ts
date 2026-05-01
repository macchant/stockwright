import { describe, expect, it } from "vitest";
import { checkCompliance } from "./compliance";
import type { Brief, Metadata } from "@/types/schema";

const baseBrief: Brief = {
  nicheId: "ceramic-still-life",
  outputType: "photo",
  engineId: "flux-2-max",
  subject: "handmade ceramic bowl",
  style: "ambient realism",
  mood: "calm",
  palette: ["amber", "ivory"],
  composition: "lower third",
  copySpace: { percent: 60, position: "upper-left" },
  enhancers: {
    subsurfaceScattering: true,
    fresnelRim: false,
    anisotropicHighlight: false,
    halation: false,
    peripheralVignetting: false,
    chromaticAberration: false,
    microGrain: true,
    causticLight: false,
  },
  negatives: [],
  notes: "",
};

const baseMetadata: Metadata = {
  title: "Handmade ceramic bowl wellness copy space",
  keywords: ["ceramic", "handmade", "copy space", "wellness", "bowl"],
  altText: "A handmade ceramic bowl.",
  tiers: { t1_specific: [], t2_styleMood: [], t3_related: [], t4_broad: [] },
};

describe("checkCompliance()", () => {
  it("passes a clean brief", () => {
    const r = checkCompliance({ brief: baseBrief, metadata: baseMetadata });
    expect(r.passed).toBe(true);
    // info-only AI disclosure reminder is fine
    expect(r.issues.every((i) => i.severity !== "block")).toBe(true);
  });

  it("blocks an artist name in subject", () => {
    const brief = { ...baseBrief, subject: "ceramic bowl in Van Gogh style" };
    const r = checkCompliance({ brief, metadata: baseMetadata });
    expect(r.passed).toBe(false);
    expect(r.issues.some((i) => i.category === "artist" && i.term === "van gogh")).toBe(true);
  });

  it("blocks a brand name in metadata title", () => {
    const md = { ...baseMetadata, title: "Apple-style minimalist bowl" };
    const r = checkCompliance({ brief: baseBrief, metadata: md });
    expect(r.passed).toBe(false);
    expect(r.issues.some((i) => i.category === "brand")).toBe(true);
  });

  it("warns on spammy keywords", () => {
    const md = { ...baseMetadata, keywords: ["beautiful", "amazing", "ceramic", "bowl"] };
    const r = checkCompliance({ brief: baseBrief, metadata: md });
    expect(r.issues.some((i) => i.category === "spam" && i.severity === "warn")).toBe(true);
  });

  it("warns on duplicate keywords", () => {
    const md = { ...baseMetadata, keywords: ["ceramic", "ceramic", "bowl"] };
    const r = checkCompliance({ brief: baseBrief, metadata: md });
    expect(r.issues.some((i) => i.term === "duplicate keywords")).toBe(true);
  });

  it("does not false-positive on partial matches (apple in 'appliance')", () => {
    const md = { ...baseMetadata, title: "kitchen appliance ceramic", keywords: ["ceramic", "appliance"] };
    const r = checkCompliance({ brief: baseBrief, metadata: md });
    expect(r.issues.some((i) => i.term === "apple")).toBe(false);
  });

  it("always emits the AI disclosure info reminder when metadata is present", () => {
    const r = checkCompliance({ brief: baseBrief, metadata: baseMetadata });
    expect(r.issues.some((i) => i.category === "ai-disclosure")).toBe(true);
  });
});
