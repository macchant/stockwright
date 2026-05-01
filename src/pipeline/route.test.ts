import { describe, expect, it } from "vitest";
import { routeForOutput, checkCompat } from "./route";

describe("routeForOutput()", () => {
  it("routes vector to Recraft V4", () => {
    expect(routeForOutput("vector").recommended.id).toBe("recraft-v4");
  });

  it("routes pattern to Midjourney V8 --tile", () => {
    expect(routeForOutput("pattern").recommended.id).toBe("midjourney-v8-tile");
  });

  it("routes logo to Ideogram 3 (never Midjourney)", () => {
    const r = routeForOutput("logo");
    expect(r.recommended.id).toBe("ideogram-3");
    expect(r.alternatives.every((e) => !e.id.startsWith("midjourney"))).toBe(true);
  });

  it("routes ui-mockup to GPT Image 2", () => {
    expect(routeForOutput("ui-mockup").recommended.id).toBe("gpt-image-2");
  });
});

describe("checkCompat()", () => {
  it("blocks Midjourney for logo with explicit message", () => {
    const msg = checkCompat("logo", "midjourney-v8");
    expect(msg).not.toBeNull();
    expect(msg!).toMatch(/30%/);
  });

  it("returns null for a sound pairing", () => {
    expect(checkCompat("photo", "flux-2-max")).toBeNull();
  });
});
