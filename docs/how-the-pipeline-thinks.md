# How the pipeline thinks

A walkthrough of one example brief flowing through every stage of stockwright. By the end of this page you'll see exactly what each stage reads, what it writes, and why.

---

## The example

A user opens stockwright, picks the **Multisensory Food Macro** niche (Adobe's #1 cited 2026 demand category), and accepts the defaults. The wizard hands the pipeline this brief:

```ts
{
  nicheId: "macro-food",
  outputType: "photo",
  engineId: "nano-banana-pro",
  subject: "single saffron threads on raw linen",
  style:   "ambient realism, tactile, lived-in food editorial",
  palette: ["warm ivory", "deep amber", "muted ochre", "soft umber"],
  mood:    "calm, editorial, tactile",
  composition: "70% open negative space upper-right for copy, subject lower-left third",
  copySpace: { percent: 70, position: "upper-right" },
  enhancers: {
    subsurfaceScattering: true,
    halation: true,
    peripheralVignetting: true,
    microGrain: true,
    kelvin: 4200,
    aperture: "f/2.8",
    focalLength: "85mm",
    /* others false / undefined */
  },
  negatives: ["no text", "no watermarks", "no humans", "no faces", "no brand logos"],
  notes: "medium format sensor, 105mm macro f/4.5, 4200K natural window light",
}
```

The orchestrator `run()` in `src/pipeline/run.ts` calls every stage in order. Here's what happens at each step.

---

## Stage 1 — `route` (already implicit in engine selection)

**File**: `src/pipeline/route.ts`
**Reads**: `outputType: "photo"`
**Writes**: nothing for this brief (engine was already chosen by the wizard from niche.suggestedEngines), but if the user diverged it would emit a `compat` warning.

The routing table:

| Output type | Recommended engine | Why |
|---|---|---|
| photo | flux-2-max | maximum photorealism |
| vector | recraft-v4 | only true SVG output |
| illustration | midjourney-v8 | strongest stylized aesthetic |
| pattern | midjourney-v8-tile | only practical seamless tiler |
| infographic | gpt-image-2 | legible labels |
| logo | ideogram-3 | typography accuracy |
| ui-mockup | gpt-image-2 | legible UI text |

The user picked **Nano Banana Pro** (the niche's first suggestion) instead of Flux 2 Max — both are valid for `photo`, so no warning fires.

---

## Stage 2 — `compose` (the 8-layer prompt)

**File**: `src/pipeline/compose.ts`
**Reads**: the entire `Brief`
**Writes**: `ComposedLayers`

The composer is a pure function. It walks the brief layer by layer:

```
L1  Output declaration  →  "Photorealistic editorial photograph"
L2  Subject            →  "single saffron threads on raw linen"
L3  Style + mood       →  "ambient realism, tactile, lived-in food editorial, calm, editorial, tactile"
L4  Palette            →  "palette of warm ivory, deep amber, muted ochre, soft umber"
L5  Technical          →  "85mm, f/2.8, 4200K, subsurface scattering, soft halation on highlights, subtle peripheral vignetting, fine analog film grain"
L6  Composition        →  "70% negative space upper-right, 70% open negative space upper-right for copy, subject lower-left third"
L7  Quality            →  "editorial quality, ambient realism, lived-in"          ← from engines["nano-banana-pro"].qualityTriggers
L8  Negatives          →  "no text, no watermarks, no humans, no faces, no brand logos"
```

**Why it's structured this way** — the first words of any prompt set the rendering mode for the model. Putting `"Photorealistic editorial photograph"` *before* the subject costs nothing but locks the model into the right family of latent space. L5 is where the senior-engineer differentiators live: `subsurface scattering` + `halation` + `micro grain` is the trio that kills "Midjourney gloss" and produces buyer-acceptable output.

---

## Stage 3 — `format` (engine-specific syntax)

**File**: `src/data/engines.ts` → `fmtNanoBanana`
**Reads**: `Brief` + `ComposedLayers`
**Writes**: `enginePrompt: string`

Nano Banana Pro (Gemini) wants natural-language sentences, not comma soup. The formatter joins the layers into prose:

```
Photorealistic editorial photograph: single saffron threads on raw linen.
Style: ambient realism, tactile, lived-in food editorial, calm, editorial, tactile.
Palette: palette of warm ivory, deep amber, muted ochre, soft umber.
Technical: 85mm, f/2.8, 4200K, subsurface scattering, soft halation on highlights,
subtle peripheral vignetting, fine analog film grain.
Composition: 70% negative space upper-right, 70% open negative space upper-right for copy,
subject lower-left third.
editorial quality, ambient realism, lived-in.
Avoid: no text, no watermarks, no humans, no faces, no brand logos.
```

Compare to what **Midjourney V8** would have produced from the same `ComposedLayers`:

```
Photorealistic editorial photograph, single saffron threads on raw linen,
ambient realism, tactile, lived-in food editorial, calm, editorial, tactile,
palette of warm ivory, deep amber, muted ochre, soft umber, 85mm, f/2.8, 4200K,
subsurface scattering, soft halation on highlights, subtle peripheral vignetting,
fine analog film grain, 70% negative space upper-right, 70% open negative space
upper-right for copy, subject lower-left third, highly detailed, cinematic
lighting, --q 2 --stylize 750 --ar 1:1 --s 250 --no no text, no watermarks, no humans, no faces, no brand logos
```

Same brief. Same composed layers. Two different prompts. **That's why engine routing has to live inside the pipeline, not in the user's head.**

---

## Stage 4 — `generateMetadata`

**File**: `src/pipeline/metadata.ts`
**Reads**: `Brief` + the niche record
**Writes**: title, alt text, four keyword tiers

The keyword generator is tier-based because microstock platforms reward different signal at different positions:

| Tier | Role | Source for our example |
|---|---|---|
| **T1** specific (≤5) | highest commercial intent | `["saffron", "threads", "linen", "copy space", "negative space"]` |
| **T2** style/mood (≤10) | use case + aesthetic | `["macro", "editorial", "tactile", "photography"]` |
| **T3** related (≤20) | concepts + niche evergreens | `["warm ivory", "deep amber", "muted ochre", "wellness", "close up", "natural light", ...]` |
| **T4** broad (≤10) | category fallback | `["still life", "design", "creative", "modern"]` |

**Title** (≤ 70 chars):
> `Single saffron threads on raw linen food copy space macro`

The title builder always injects `"copy space"` when `brief.copySpace.percent ≥ 30%`. This is buyer-intent gold — search engines on Adobe and Shutterstock weight title words ~3× higher than keyword-list words. Missing this token at 70% open space is leaving money on the table.

**Alt text**:
> `Single saffron threads on raw linen, warm ivory and deep amber palette with 70% copy space upper right.`

---

## Stage 5 — `checkCompliance`

**File**: `src/pipeline/compliance.ts`
**Reads**: `Brief` + `Metadata`
**Writes**: `ComplianceReport { passed, issues[] }`

Four severity-tiered scans, each with a remediation hint:

| Category | Looks for | Severity |
|---|---|---|
| `artist` | "in the style of {painter}", artist surnames | **block** |
| `brand` | Apple, Nike, Coca-Cola, Lego, Disney, etc. | **block** |
| `person` | named celebrities, public figures | **block** |
| `character` | Pikachu, Mickey, Batman, etc. | **block** |
| `ai-disclosure` | missing "AI generated" if platform requires | warn |
| `spam` | "best amazing professional ultra" stuffing | warn |

For our saffron-on-linen brief: **passed = true, issues = []**. The brief has no IP risk — saffron is a commodity, linen is a material, no person/brand/character is mentioned. This is exactly why food macro is the #1 priority niche: zero compliance friction.

---

## Stage 6 — `checkNorthStar`

**File**: `src/pipeline/northstar.ts`
**Reads**: `Brief`, `Metadata`, optional `recentTitles`, optional manual answers
**Writes**: 5 answers + score (0–5) + verdict (`upload | fix | delete`)

| # | Question | Mode | Result for our brief |
|---|---|---|---|
| Q1 | Does this serve a clear buyer need? | manual | (defaults `null` until user answers) |
| Q2 | Does the composition reserve copy space? | **auto** | ✅ pass — `copySpace.percent = 70` ≥ 30 |
| Q3 | Different from your last 10? | manual | (compares against `recentTitles[]` if provided) |
| Q4 | Holds up under zoom inspection? | manual | (defaults `null`) |
| Q5 | Is the metadata buyer-quality? | **auto** | ✅ pass — title has utility token, ≥ 25 keywords |

Score: 2/5 auto-passes. Verdict: `fix` until the user clicks the manual yes/no chips on Q1/Q3/Q4. After confirming, the verdict flips to `upload`.

**Why manual + auto?** Q2 and Q5 are deterministic — they can be machine-verified. Q1, Q3, Q4 require human judgment about the buyer and your portfolio. Pretending those can be automated produces false confidence; surfacing them as explicit gates produces ship-quality output.

---

## Stage 7 — `buildExports` + `buildIptc`

**File**: `src/pipeline/export.ts`
**Reads**: filename, `Metadata`, `Brief`
**Writes**: 5 `PlatformExport` rows + a single `iptc` block string

Each platform demands its own column order and quoting rules. The export stage encodes those rules:

```
Adobe Stock:
filename,title,keywords,category,releases
saffron-threads.jpg,"Single saffron threads on raw linen food copy space macro","saffron,threads,linen,copy space,negative space,macro,editorial,...",1,

Freepik:
filename,title,description,tags
saffron-threads.jpg,"Single saffron threads on raw linen...","Single saffron threads on raw linen, warm ivory and deep amber palette...","saffron,threads,linen,..."

Shutterstock:
Filename,Description,Keywords,Categories,Editorial
saffron-threads.jpg,"Single saffron threads on raw linen...","saffron,threads,linen,...",Food and drink,no
```

Plus an IPTC sidecar block ready to embed via `exiftool -j`:

```
Title:    Single saffron threads on raw linen food copy space macro
Caption:  Single saffron threads on raw linen, warm ivory and deep amber palette...
Keywords: saffron;threads;linen;copy space;negative space;macro;editorial;...
```

---

## Stage 8 — `postPipeline` + `resolutionAdvice`

**File**: `src/pipeline/export.ts`
**Reads**: `Brief`
**Writes**: a numbered checklist + a resolution recommendation

The post-pipeline checklist is platform-agnostic and tells you what to do *after* the model returns:

```
1. Upscale     → Topaz Photo AI Gigapixel, 2× factor, mode "Standard v2"
2. Color check → Verify against Adobe stock-acceptable gamut (sRGB)
3. Inspect     → 100% zoom; reject if any AI-fingerprint artifacts visible
4. Embed IPTC  → exiftool -json= sidecar.json image.jpg
5. Submit      → Adobe → Freepik → Shutterstock (in priority order)
```

Resolution advice for our brief:

```
source: 85mm photo at 1:1 aspect → expect ~1024×1024 native
action: upscale 2× → 2048×2048
notes:  Adobe min is 4 MP; 2048² = 4.19 MP, just clears the bar.
```

---

## What `Output` looks like in the end

```ts
{
  brief:      { /* the original input */ },
  engine:     { id: "nano-banana-pro", name: "Nano Banana Pro", ... },
  composed:   { l1: "...", l2: "...", ..., l8: "..." },
  enginePrompt: "Photorealistic editorial photograph: single saffron threads on raw linen. Style: ...",
  compliance: { passed: true, issues: [] },
  northStar:  { score: 2, verdict: "fix", q1_buyerNeed: { value: null, ... }, ... },
  metadata:   { title: "...", keywords: [25–49 items], altText: "...", tiers: { ... } },
  exports:    [ /* 5 platform CSVs */ ],
  iptc:       "Title: ...\nCaption: ...\nKeywords: ...",
  postPipeline: [ /* 5 numbered steps */ ],
  resolution:   { source: "...", action: "...", notes: "..." },
}
```

Every field is the deterministic output of a pure function. Run the same brief twice, get byte-identical output. That's why the test suite (`npm test` → 35 passing) can pin behaviour down with confidence.

---

## The mental model

```
   ┌──────────────────────────────────────────────────────────────┐
   │   USER (wizard)                                              │
   │     └─► Brief                                                │
   └─────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
   ┌─────────────────────────────────────────────────────────────┐
   │   PIPELINE (pure)                                            │
   │                                                              │
   │   route → compose → format → metadata → compliance →         │
   │   northstar → exports → iptc → post-pipeline → resolution    │
   │                                                              │
   └─────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
   ┌─────────────────────────────────────────────────────────────┐
   │   OUTPUT (typed bundle)                                      │
   │     • engine prompt                                          │
   │     • compliance verdict                                     │
   │     • North Star verdict                                     │
   │     • metadata (title, alt, 4 keyword tiers)                 │
   │     • 5 platform CSVs + IPTC sidecar                         │
   │     • 5-step post-generation checklist                       │
   └──────────────────────────────────────────────────────────────┘
```

The wizard is a **disposable rendering layer**. The pipeline is the value. Swap the wizard for a CLI, an API, or a Notion plugin — the pipeline is untouched. That's the architectural bet stockwright is built on.
