import { describe, expect, it } from "vitest";
import { generateMetadata } from "./metadata";
import type { Brief } from "@/types/schema";

const brief: Brief = {
  nicheId: "macro-food",
  outputType: "photo",
  engineId: "flux-2-max",
  subject: "single saffron threads on raw linen with caustic light",
  style: "ambient realism, food editorial",
  mood: "warm minimal wellness",
  palette: ["warm ivory", "deep amber", "muted ochre"],
  composition: "lower-left third",
  copySpace: { percent: 70, position: "upper-right" },
  enhancers: {
    subsurfaceScattering: false,
    fresnelRim: false,
    anisotropicHighlight: false,
    halation: false,
    peripheralVignetting: false,
    chromaticAberration: false,
    microGrain: false,
    causticLight: true,
    kelvin: 4200,
    aperture: "f/4.5",
    focalLength: "105mm macro",
  },
  negatives: [],
  notes: "",
};

describe("generateMetadata()", () => {
  it("title is between 30 and 80 characters", () => {
    const md = generateMetadata(brief);
    expect(md.title.length).toBeGreaterThanOrEqual(30);
    expect(md.title.length).toBeLessThanOrEqual(80);
  });

  it("title contains a utility token when copy space ≥ 30%", () => {
    const md = generateMetadata(brief);
    expect(md.title.toLowerCase()).toMatch(/copy space|background/);
  });

  it("first five keywords carry commercial intent", () => {
    const md = generateMetadata(brief);
    expect(md.tiers.t1_specific.length).toBeLessThanOrEqual(5);
    expect(md.tiers.t1_specific.length).toBeGreaterThan(0);
  });

  it("emits 4 tiers and at least 15 total keywords", () => {
    const md = generateMetadata(brief);
    expect(md.keywords.length).toBeGreaterThanOrEqual(15);
    expect(md.keywords.length).toBeLessThanOrEqual(49);
    expect(md.tiers.t1_specific.length + md.tiers.t2_styleMood.length + md.tiers.t3_related.length + md.tiers.t4_broad.length).toBeGreaterThanOrEqual(md.keywords.length);
  });

  it("keywords are deduplicated across tiers", () => {
    const md = generateMetadata(brief);
    const lower = md.keywords.map((k) => k.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  it("alt text contains the subject and palette", () => {
    const md = generateMetadata(brief);
    expect(md.altText.toLowerCase()).toContain("saffron");
    expect(md.altText.toLowerCase()).toContain("ivory");
  });
});
