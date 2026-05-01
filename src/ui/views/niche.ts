import { h } from "../dom";
import type { WizardState } from "../state";
import { briefFromNiche } from "../state";
import { NICHES } from "@/data/niches";
import type { Niche } from "@/types/schema";

export function renderNicheStep(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const groups: Record<string, Niche[]> = {};
  for (const n of NICHES) {
    const key = n.priority;
    (groups[key] ??= []).push(n);
  }
  const order: Array<keyof typeof groups> = ["priority", "high", "medium"];

  return h("section", { class: "anim-in space-y-6" },
    h("header", { class: "space-y-2" },
      h("h2", { class: "heading-display text-3xl" }, "Pick a niche"),
      h("p", { class: "text-ink-200 max-w-2xl text-sm leading-relaxed" },
        "Each niche is a strategic template encoding priority, engine routing, palette, and evergreen keywords. Start here to seed a publishable brief in seconds.",
      ),
    ),
    ...order.flatMap((priority) => {
      const items = groups[priority] ?? [];
      if (!items.length) return [];
      return [
        h("div", { class: "flex items-center gap-3" },
          h("span", { class: `chip ${priority === "priority" ? "chip-active" : ""}` }, priorityLabel(priority)),
          h("div", { class: "divider flex-1" }),
        ),
        h("div", { class: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3" },
          ...items.map((n) => nicheCard(n, state, onChange)),
        ),
      ];
    }),
  );
}

function priorityLabel(p: string): string {
  if (p === "priority") return "Priority — 2026 demand";
  if (p === "high") return "High value";
  return "Medium value";
}

function nicheCard(n: Niche, state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const active = state.brief.nicheId === n.id;
  return h("button", {
      type: "button",
      class: `panel p-4 text-left transition-colors ${active ? "border-gold-500/70 bg-gold-500/5" : "hover:border-ink-300"}`,
      onclick: () => {
        const nextBrief = briefFromNiche(n.id);
        onChange({ ...state, brief: nextBrief, step: "niche" });
      },
    },
    h("div", { class: "flex items-start justify-between gap-3 mb-2" },
      h("h3", { class: "heading-display text-lg leading-tight" }, n.name),
      h("span", { class: "chip" }, n.category),
    ),
    h("p", { class: "text-ink-200 text-xs leading-relaxed mb-3" }, n.buyerNote),
    h("div", { class: "flex flex-wrap gap-1.5" },
      ...n.evergreenKeywords.slice(0, 6).map((k) => h("span", { class: "chip text-[10px]" }, k)),
    ),
  );
}
