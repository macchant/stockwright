import { h } from "../dom";
import { patchBrief, type WizardState } from "../state";
import { APERTURE_PRESETS, FOCAL_LENGTH_PRESETS, KELVIN_PRESETS } from "@/data/lexicon";
import type { Enhancers } from "@/types/schema";

interface Toggle {
  key: keyof Pick<Enhancers,
    "subsurfaceScattering" | "fresnelRim" | "anisotropicHighlight" |
    "halation" | "peripheralVignetting" | "chromaticAberration" |
    "microGrain" | "causticLight">;
  label: string;
  why: string;
}

const PHYSICS: ReadonlyArray<Toggle> = [
  { key: "subsurfaceScattering", label: "Subsurface scattering", why: "Translucent materials — marble, skin, ceramic glaze, wax." },
  { key: "fresnelRim",           label: "Fresnel rim",           why: "Bright edge on curved glass, ceramic, water." },
  { key: "anisotropicHighlight", label: "Anisotropic highlight", why: "Brushed metal, hair, silk — stretched directional highlights." },
];

const OPTICS: ReadonlyArray<Toggle> = [
  { key: "halation",             label: "Halation",              why: "Soft bloom around highlights — analogue film feel." },
  { key: "peripheralVignetting", label: "Peripheral vignetting", why: "Corners darker than center — fights AI's perfect exposure." },
  { key: "chromaticAberration",  label: "Chromatic aberration",  why: "Edge fringing — proves real glass was used." },
  { key: "microGrain",           label: "Micro grain",           why: "Kills the Midjourney gloss. Buyers reject glossy AI plates." },
  { key: "causticLight",         label: "Caustic light",         why: "Refracted light curves on adjacent surfaces." },
];

export function renderEnhanceStep(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const isPhoto = state.brief.outputType === "photo";
  return h("section", { class: "anim-in space-y-6" },
    h("header", { class: "space-y-2" },
      h("h2", { class: "heading-display text-3xl" }, "Physics & optics"),
      h("p", { class: "text-ink-200 text-sm max-w-2xl leading-relaxed" },
        "These are the senior-engineer differentiators. Each toggle maps to a real physical phenomenon diffusion models learned from photographic training data. Use sparingly and only where appropriate.",
      ),
    ),

    h("div", { class: "grid grid-cols-1 lg:grid-cols-2 gap-4" },
      h("div", { class: "panel p-4 space-y-3" },
        h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Material physics"),
        ...PHYSICS.map((t) => toggleRow(t, state, onChange)),
      ),
      h("div", { class: "panel p-4 space-y-3" },
        h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Optical imperfections"),
        ...OPTICS.map((t) => toggleRow(t, state, onChange)),
      ),
    ),

    isPhoto ? h("div", { class: "panel p-4 space-y-4" },
      h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Camera specs"),
      h("div", { class: "grid grid-cols-1 md:grid-cols-3 gap-3" },
        selectField("Color temp (Kelvin)",
          KELVIN_PRESETS.map((p) => ({ value: String(p.kelvin), label: `${p.kelvin}K — ${p.label}` })),
          state.brief.enhancers.kelvin ? String(state.brief.enhancers.kelvin) : "",
          (v) => onChange({ ...state, brief: patchBrief(state.brief, { enhancers: withKelvin(state.brief.enhancers, v) }) }),
        ),
        selectField("Aperture",
          APERTURE_PRESETS.map((p) => ({ value: p.value, label: `${p.value} — ${p.label}` })),
          state.brief.enhancers.aperture ?? "",
          (v) => onChange({ ...state, brief: patchBrief(state.brief, { enhancers: withAperture(state.brief.enhancers, v) }) }),
        ),
        selectField("Focal length",
          FOCAL_LENGTH_PRESETS.map((p) => ({ value: p.value, label: `${p.value} — ${p.label}` })),
          state.brief.enhancers.focalLength ?? "",
          (v) => onChange({ ...state, brief: patchBrief(state.brief, { enhancers: withFocal(state.brief.enhancers, v) }) }),
        ),
      ),
    ) : null,

    h("div", { class: "panel p-4 space-y-3" },
      h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Negatives"),
      h("input", {
        class: "input font-mono",
        value: state.brief.negatives.join(", "),
        oninput: (e: Event) => {
          const raw = (e.target as HTMLInputElement).value.split(",").map((s) => s.trim()).filter(Boolean);
          onChange({ ...state, brief: patchBrief(state.brief, { negatives: raw }) });
        },
      }),
      h("p", { class: "text-ink-300 text-[11px]" }, "Comma-separated. These are appended into the engine-specific negative block."),
    ),
  );
}

function toggleRow(t: Toggle, state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const on = state.brief.enhancers[t.key];
  return h("button", {
      type: "button",
      class: "w-full flex items-start gap-3 text-left py-2 hover:bg-ink-700/40 rounded px-2 transition-colors",
      onclick: () => onChange({ ...state, brief: patchBrief(state.brief, { enhancers: { ...state.brief.enhancers, [t.key]: !on } }) }),
    },
    h("span", { class: `tick ${on ? "checked" : ""} mt-1 shrink-0` }),
    h("span", { class: "flex-1" },
      h("div", { class: "text-sm text-ink-100" }, t.label),
      h("div", { class: "text-[11px] text-ink-300 leading-relaxed" }, t.why),
    ),
  );
}

function withKelvin(e: Enhancers, v: string): Enhancers {
  const { kelvin: _omit, ...rest } = e;
  void _omit;
  return v ? { ...rest, kelvin: Number(v) } : rest;
}
function withAperture(e: Enhancers, v: string): Enhancers {
  const { aperture: _omit, ...rest } = e;
  void _omit;
  return v ? { ...rest, aperture: v } : rest;
}
function withFocal(e: Enhancers, v: string): Enhancers {
  const { focalLength: _omit, ...rest } = e;
  void _omit;
  return v ? { ...rest, focalLength: v } : rest;
}

function selectField(
  label: string,
  options: ReadonlyArray<{ value: string; label: string }>,
  current: string,
  onPick: (v: string) => void,
): HTMLElement {
  return h("label", { class: "block" },
    h("span", { class: "field-label" }, label),
    h("select", {
        class: "select",
        onchange: (e: Event) => onPick((e.target as HTMLSelectElement).value),
      },
      h("option", { value: "" }, "— none —"),
      ...options.map((o) =>
        h("option", { value: o.value, ...(o.value === current ? { selected: true } : {}) }, o.label),
      ),
    ),
  );
}
