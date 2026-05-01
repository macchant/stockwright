import { describe, expect, it } from "vitest";
import { compose, format } from "./compose";
import type { Brief } from "@/types/schema";

const sample: Brief = {
  nicheId: "macro-food",
  outputType: "photo",
  engineId: "flux-2-max",
  subject: "single saffron threads scattered on raw linen",
  style: "ambient realism, tactile food editorial",
  mood: "warm, lived-in",
  palette: ["warm ivory", "deep amber", "muted ochre"],
  composition: "subject lower-left third",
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
    kelvin: 4200,
    aperture: "f/4.5",
    focalLength: "105mm macro",
  },
  negatives: ["plastic", "shiny"],
  notes: "",
};

describe("compose()", () => {
  it("declares output type in L1", () => {
    const c = compose(sample);
    expect(c.l1_outputDeclaration).toMatch(/photo/i);
  });

  it("includes Kelvin/aperture/focal in L5 for photo", () => {
    const c = compose(sample);
    expect(c.l5_technical).toContain("105mm macro");
    expect(c.l5_technical).toContain("f/4.5");
    expect(c.l5_technical).toContain("4200K");
  });

  it("includes physics enhancers in L5", () => {
    const c = compose(sample);
    expect(c.l5_technical).toContain("halation");
    expect(c.l5_technical).toContain("vignetting");
    expect(c.l5_technical).toContain("grain");
  });

  it("declares copy space in L6", () => {
    const c = compose(sample);
    expect(c.l6_composition).toContain("70%");
    expect(c.l6_composition).toContain("upper-right");
  });

  it("includes palette in L4", () => {
    const c = compose(sample);
    expect(c.l4_palette).toContain("warm ivory");
    expect(c.l4_palette).toContain("deep amber");
  });
});

describe("format()", () => {
  it("formats Flux 2 Max as dense prose with aspect ratio", () => {
    const c = compose(sample);
    const out = format(sample, c);
    expect(out).toMatch(/Aspect ratio/);
    expect(out).toContain("saffron");
  });

  it("formats Midjourney with --ar and --no flags", () => {
    const brief = { ...sample, engineId: "midjourney-v8" } as Brief;
    const c = compose(brief);
    const out = format(brief, c);
    expect(out).toMatch(/--ar/);
    expect(out).toMatch(/--no/);
  });

  it("formats Recraft as flat-vector instruction", () => {
    const brief = { ...sample, engineId: "recraft-v4", outputType: "vector" } as Brief;
    const c = compose(brief);
    const out = format(brief, c);
    expect(out).toContain("flat 2D");
    expect(out).toContain("clean paths");
  });
});
