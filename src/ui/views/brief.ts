import { h } from "../dom";
import { patchBrief, type WizardState } from "../state";
import { nicheById } from "@/data/niches";
import type { CopyPosition } from "@/types/schema";

const POSITIONS: ReadonlyArray<CopyPosition> = [
  "upper-left", "upper-center", "upper-right",
  "left",       "center",       "right",
  "lower-left", "lower-center", "lower-right",
];

export function renderBriefStep(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const niche = nicheById(state.brief.nicheId);

  return h("section", { class: "anim-in space-y-6" },
    h("header", { class: "space-y-2" },
      h("h2", { class: "heading-display text-3xl" }, "Describe the shot"),
      h("p", { class: "text-ink-200 text-sm max-w-2xl leading-relaxed" },
        "Fill the subject, style, palette, and composition. The niche provided sensible defaults — tighten them with specifics, not adjectives.",
      ),
    ),

    h("div", { class: "grid grid-cols-1 lg:grid-cols-2 gap-4" },
      // Subject
      h("div", { class: "panel p-4 space-y-3" },
        h("label", { class: "field-label" }, "Subject"),
        h("textarea", {
            class: "textarea",
            placeholder: "single saffron threads on raw linen with caustic light",
            rows: 3,
            oninput: (e: Event) => onChange({ ...state, brief: patchBrief(state.brief, { subject: (e.target as HTMLTextAreaElement).value }) }),
          },
          state.brief.subject,
        ),
        niche && niche.subjectExamples.length > 0 ? h("div", { class: "flex flex-wrap gap-1.5 pt-1" },
          ...niche.subjectExamples.map((ex) =>
            h("button", {
              type: "button",
              class: "chip hover:chip-active",
              onclick: () => onChange({ ...state, brief: patchBrief(state.brief, { subject: ex }) }),
            }, ex.length > 48 ? ex.slice(0, 45) + "…" : ex),
          ),
        ) : null,
      ),

      // Style + mood
      h("div", { class: "panel p-4 space-y-3" },
        h("label", { class: "field-label" }, "Style"),
        h("input", {
          class: "input",
          value: state.brief.style,
          placeholder: "ambient realism, tactile, lived-in food editorial",
          oninput: (e: Event) => onChange({ ...state, brief: patchBrief(state.brief, { style: (e.target as HTMLInputElement).value }) }),
        }),
        h("label", { class: "field-label" }, "Mood"),
        h("input", {
          class: "input",
          value: state.brief.mood,
          placeholder: "calm, editorial, tactile",
          oninput: (e: Event) => onChange({ ...state, brief: patchBrief(state.brief, { mood: (e.target as HTMLInputElement).value }) }),
        }),
      ),

      // Palette
      h("div", { class: "panel p-4 space-y-3" },
        h("label", { class: "field-label" }, "Palette"),
        h("input", {
          class: "input font-mono",
          value: state.brief.palette.join(", "),
          placeholder: "warm ivory, deep amber, muted ochre",
          oninput: (e: Event) => {
            const raw = (e.target as HTMLInputElement).value.split(",").map((s) => s.trim()).filter(Boolean);
            onChange({ ...state, brief: patchBrief(state.brief, { palette: raw }) });
          },
        }),
        h("p", { class: "text-ink-300 text-[11px] leading-relaxed" }, "Comma-separated, named colors. Avoid generic 'warm colors' — be specific."),
      ),

      // Composition
      h("div", { class: "panel p-4 space-y-3" },
        h("label", { class: "field-label" }, "Composition"),
        h("textarea", {
            class: "textarea",
            rows: 3,
            placeholder: "70% open negative space upper-right for copy, subject lower-left third",
            oninput: (e: Event) => onChange({ ...state, brief: patchBrief(state.brief, { composition: (e.target as HTMLTextAreaElement).value }) }),
          },
          state.brief.composition,
        ),

        h("label", { class: "field-label" }, `Copy space ${state.brief.copySpace.percent}%`),
        h("input", {
          type: "range",
          min: 0, max: 90, step: 5,
          value: state.brief.copySpace.percent,
          class: "w-full accent-gold-500",
          oninput: (e: Event) => {
            const percent = Number((e.target as HTMLInputElement).value);
            onChange({ ...state, brief: patchBrief(state.brief, { copySpace: { ...state.brief.copySpace, percent } }) });
          },
        }),

        h("label", { class: "field-label" }, "Copy position"),
        h("div", { class: "grid grid-cols-3 gap-1 max-w-[220px]" },
          ...POSITIONS.map((p) => {
            const active = state.brief.copySpace.position === p;
            return h("button", {
                type: "button",
                class: `h-10 rounded border text-[10px] font-mono uppercase tracking-wide transition-colors ${active ? "border-gold-500 bg-gold-500/10 text-gold-400" : "border-ink-600 text-ink-300 hover:border-ink-300"}`,
                title: p,
                onclick: () => onChange({ ...state, brief: patchBrief(state.brief, { copySpace: { ...state.brief.copySpace, position: p } }) }),
              },
              p.replace("-", "·"),
            );
          }),
        ),
      ),
    ),
  );
}
