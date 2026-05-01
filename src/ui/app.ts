/**
 * Wizard controller. Owns the top-level render loop and step navigation.
 */

import { clear, h, mount } from "./dom";
import { createDefaultState, STEPS, type WizardState, type StepId } from "./state";
import { renderNicheStep } from "./views/niche";
import { renderEngineStep } from "./views/engine";
import { renderBriefStep } from "./views/brief";
import { renderEnhanceStep } from "./views/enhance";
import { renderReviewStep } from "./views/review";

export function createApp(root: HTMLElement): void {
  let state = createDefaultState();

  const render = (): void => {
    mount(root, shell(state, onChange));
  };

  const onChange = (next: WizardState): void => {
    state = next;
    render();
  };

  render();
}

function shell(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  return h("div", { class: "min-h-screen flex flex-col" },
    header(),
    stepper(state, onChange),
    h("main", { class: "flex-1 w-full max-w-6xl mx-auto px-5 pb-20" },
      currentView(state, onChange),
    ),
    footerNav(state, onChange),
  );
}

function header(): HTMLElement {
  return h("header", { class: "w-full border-b border-ink-600/60 bg-ink-900/80 backdrop-blur sticky top-0 z-30" },
    h("div", { class: "max-w-6xl mx-auto px-5 py-4 flex items-center justify-between" },
      h("div", { class: "flex items-baseline gap-3" },
        h("span", { class: "heading-display text-2xl tracking-tight" }, "stockwright"),
        h("span", { class: "font-mono text-[10px] uppercase tracking-[0.25em] text-ink-300" }, "microstock production engine"),
      ),
      h("a", {
        href: "https://github.com/macchant/stockwright",
        target: "_blank",
        rel: "noopener",
        class: "font-mono text-[10px] uppercase tracking-[0.2em] text-ink-300 hover:text-ink-100",
      }, "github"),
    ),
  );
}

function stepper(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const activeIdx = STEPS.findIndex((s) => s.id === state.step);
  return h("nav", { class: "w-full bg-ink-900/60 border-b border-ink-600/40" },
    h("div", { class: "max-w-6xl mx-auto px-5 py-3 flex items-center gap-2" },
      ...STEPS.flatMap((s, i) => {
        const status = i < activeIdx ? "done" : i === activeIdx ? "active" : "";
        const btn = h("button", {
            type: "button",
            class: `flex items-center gap-2 px-2 py-1 rounded hover:bg-ink-800/60 ${status === "active" ? "text-ink-100" : "text-ink-300"}`,
            onclick: () => onChange({ ...state, step: s.id }),
          },
          h("span", { class: `step-dot ${status}` }),
          h("span", { class: "font-mono text-[10px] uppercase tracking-[0.22em]" }, `${i + 1}. ${s.label}`),
        );
        const sep = i < STEPS.length - 1
          ? h("span", { class: "w-6 h-px bg-ink-500/50 mx-1" })
          : null;
        return sep ? [btn, sep] : [btn];
      }),
    ),
  );
}

function currentView(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const wrap = h("div", { class: "pt-6" });
  const view: HTMLElement = viewFor(state.step, state, onChange);
  clear(wrap);
  wrap.appendChild(view);
  return wrap;
}

function viewFor(step: StepId, state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  switch (step) {
    case "niche":   return renderNicheStep(state, onChange);
    case "engine":  return renderEngineStep(state, onChange);
    case "brief":   return renderBriefStep(state, onChange);
    case "enhance": return renderEnhanceStep(state, onChange);
    case "review":  return renderReviewStep(state, onChange);
  }
}

function footerNav(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const idx = STEPS.findIndex((s) => s.id === state.step);
  const prev = STEPS[idx - 1];
  const next = STEPS[idx + 1];

  return h("div", { class: "sticky bottom-0 w-full bg-ink-900/90 backdrop-blur border-t border-ink-600/60" },
    h("div", { class: "max-w-6xl mx-auto px-5 py-3 flex items-center justify-between gap-3" },
      h("div", { class: "text-[11px] font-mono text-ink-300 uppercase tracking-wider hidden md:block" },
        `step ${idx + 1} / ${STEPS.length}`,
      ),
      h("div", { class: "flex items-center gap-2 ml-auto" },
        prev ? h("button", {
          type: "button",
          class: "btn btn-ghost",
          onclick: () => onChange({ ...state, step: prev.id }),
        }, `← ${prev.label}`) : null,
        next ? h("button", {
          type: "button",
          class: "btn btn-primary",
          onclick: () => onChange({ ...state, step: next.id }),
        }, `${next.label} →`) : null,
      ),
    ),
  );
}
