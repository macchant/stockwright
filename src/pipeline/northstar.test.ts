import { describe, expect, it } from "vitest";
import { checkNorthStar } from "./northstar";
import type { Brief, Metadata } from "@/types/schema";

const brief: Brief = {
  nicheId: "macro-food",
  outputType: "photo",
  engineId: "flux-2-max",
  subject: "saffron threads on raw linen",
  style: "ambient realism",
  mood: "warm",
  palette: ["warm ivory", "deep amber"],
  composition: "lower third",
  copySpace: { percent: 70, position: "upper-right" },
  enhancers: {
    subsurfaceScattering: false,
    fresnelRim: false,
    anisotropicHighlight: false,
    halation: true,
    peripheralVignetting: true,
    chromaticAberration: false,
    microGrain: true,
    causticLight: false,
  },
  negatives: [],
  notes: "",
};

const metadata: Metadata = {
  title: "Saffron threads macro editorial wellness copy space",
  keywords: ["saffron", "macro", "editorial", "wellness", "copy space", "ingredient"],
  altText: "Saffron threads on linen.",
  tiers: { t1_specific: [], t2_styleMood: [], t3_related: [], t4_broad: [] },
};

describe("checkNorthStar()", () => {
  it("auto-passes Q2 when copy space ≥ 30%", () => {
    const r = checkNorthStar({ brief, metadata });
    expect(r.q2_copySpace.value).toBe(true);
    expect(r.q2_copySpace.auto).toBe(true);
  });

  it("auto-fails Q2 when copy space below threshold", () => {
    const b = { ...brief, copySpace: { percent: 10, position: "center" as const } };
    const r = checkNorthStar({ brief: b, metadata });
    expect(r.q2_copySpace.value).toBe(false);
  });

  it("auto-passes Q5 when title has utility token + first 5 keywords have commercial intent", () => {
    const r = checkNorthStar({ brief, metadata });
    expect(r.q5_metadata.value).toBe(true);
  });

  it("auto-fails Q5 when title lacks utility token", () => {
    const md = { ...metadata, title: "Saffron threads" };
    const r = checkNorthStar({ brief, metadata: md });
    expect(r.q5_metadata.value).toBe(false);
  });

  it("Q3 returns null when no recent history is provided", () => {
    const r = checkNorthStar({ brief, metadata });
    expect(r.q3_differentFromLast10.value).toBeNull();
  });

  it("Q3 fails when subject overlaps with recent titles", () => {
    const r = checkNorthStar({
      brief,
      metadata,
      recentTitles: ["saffron threads on slate", "saffron macro close up"],
    });
    expect(r.q3_differentFromLast10.value).toBe(false);
  });

  it("verdict is 'upload' with all auto-passes + manual yes on Q1/Q4", () => {
    const r = checkNorthStar({
      brief,
      metadata,
      manual: { q1: true, q4: true },
      recentTitles: ["mountain landscape", "ocean waves"],
    });
    expect(r.verdict).toBe("upload");
    expect(r.score).toBeGreaterThanOrEqual(4);
  });

  it("verdict is 'delete' when most checks fail", () => {
    const b = { ...brief, copySpace: { percent: 5, position: "center" as const } };
    const md = { ...metadata, title: "image", keywords: ["nice", "good", "photo"] };
    const r = checkNorthStar({ brief: b, metadata: md, manual: { q1: false, q4: false } });
    expect(r.verdict).toBe("delete");
  });
});
