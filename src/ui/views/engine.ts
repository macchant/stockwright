import { h } from "../dom";
import { patchBrief, type WizardState } from "../state";
import { ENGINES } from "@/data/engines";
import { routeForOutput, checkCompat } from "@/pipeline/route";
import type { OutputType, EngineId } from "@/types/schema";

const OUTPUTS: ReadonlyArray<{ id: OutputType; label: string }> = [
  { id: "photo",        label: "Photo" },
  { id: "vector",       label: "Vector" },
  { id: "illustration", label: "Illustration" },
  { id: "pattern",      label: "Pattern" },
  { id: "3d",           label: "3D Render" },
  { id: "infographic",  label: "Infographic" },
  { id: "logo",         label: "Logo" },
  { id: "ui-mockup",    label: "UI Mockup" },
];

export function renderEngineStep(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const route = routeForOutput(state.brief.outputType);
  const compat = checkCompat(state.brief.outputType, state.brief.engineId);

  return h("section", { class: "anim-in space-y-6" },
    h("header", { class: "space-y-2" },
      h("h2", { class: "heading-display text-3xl" }, "Output & engine"),
      h("p", { class: "text-ink-200 text-sm max-w-2xl leading-relaxed" },
        "Routing reflects 2026 engine rankings. Switch freely — warnings surface when you diverge from the recommended path.",
      ),
    ),

    h("div", { class: "panel p-4 space-y-3" },
      h("label", { class: "field-label" }, "Output type"),
      h("div", { class: "flex flex-wrap gap-2" },
        ...OUTPUTS.map((o) => {
          const active = state.brief.outputType === o.id;
          return h("button", {
              type: "button",
              class: `chip ${active ? "chip-active" : ""}`,
              onclick: () => {
                const nextRoute = routeForOutput(o.id);
                onChange({
                  ...state,
                  brief: patchBrief(state.brief, { outputType: o.id, engineId: nextRoute.recommended.id }),
                });
              },
            },
            o.label,
          );
        }),
      ),
    ),

    h("div", { class: "panel p-4 space-y-3" },
      h("div", { class: "flex items-center justify-between" },
        h("label", { class: "field-label mb-0" }, "Engine"),
        h("span", { class: "chip" }, `rec: ${route.recommended.name}`),
      ),
      h("p", { class: "text-ink-200 text-xs leading-relaxed" }, route.rationale),
      h("div", { class: "grid grid-cols-1 md:grid-cols-2 gap-3 pt-2" },
        ...ENGINES.map((e) => engineCard(e.id, e.name, e.vendor, e.strengths, state, onChange)),
      ),
      compat ? h("div", { class: "severity-warn border rounded-md p-3 text-xs leading-relaxed mt-2" },
        h("strong", { class: "font-mono uppercase tracking-wider" }, "Compatibility: "),
        compat,
      ) : null,
    ),
  );
}

function engineCard(
  id: EngineId,
  name: string,
  vendor: string,
  strengths: ReadonlyArray<string>,
  state: WizardState,
  onChange: (s: WizardState) => void,
): HTMLElement {
  const active = state.brief.engineId === id;
  return h("button", {
      type: "button",
      class: `panel-inset p-3 text-left transition-colors ${active ? "border-gold-500/70 bg-gold-500/5" : "hover:border-ink-300"}`,
      onclick: () => onChange({ ...state, brief: patchBrief(state.brief, { engineId: id }) }),
    },
    h("div", { class: "flex items-center justify-between mb-1" },
      h("span", { class: "font-sans text-sm text-ink-100" }, name),
      h("span", { class: "text-[10px] font-mono text-ink-300" }, vendor),
    ),
    h("p", { class: "text-ink-200 text-[11px] leading-relaxed" }, strengths.slice(0, 2).join(" · ")),
  );
}
