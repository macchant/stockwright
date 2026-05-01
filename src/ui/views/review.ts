import { h, copy, download } from "../dom";
import type { WizardState } from "../state";
import { run } from "@/pipeline/run";
import type {
  Output, ComplianceIssue, NorthStarReport, NorthStarAnswer, PlatformExport,
} from "@/types/schema";

export function renderReviewStep(state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  let output: Output;
  try {
    output = run({
      brief: state.brief,
      ...(state.recentTitles.length ? { recentTitles: state.recentTitles } : {}),
      manualNorthStar: state.manual,
    });
  } catch (err) {
    return h("div", { class: "severity-block border rounded-md p-4" },
      `Pipeline error: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  return h("section", { class: "anim-in space-y-6" },
    h("header", { class: "flex flex-wrap items-end justify-between gap-3" },
      h("div", { class: "space-y-1" },
        h("h2", { class: "heading-display text-3xl" }, "Review & export"),
        h("p", { class: "text-ink-200 text-sm max-w-2xl leading-relaxed" },
          `Engine: ${output.engine.name}. Prompt composed, compliance checked, North Star gated, metadata generated, and multi-platform CSVs ready to download.`,
        ),
      ),
      h("div", { class: "flex gap-2" },
        h("button", {
          class: "btn btn-ghost",
          onclick: () => downloadBundle(output),
        }, "Download bundle"),
      ),
    ),

    promptCard(output),
    complianceCard(output.compliance.issues, output.compliance.passed),
    northStarCard(output.northStar, state, onChange),
    metadataCard(output),
    exportsCard(output.exports),
    postPipelineCard(output),
  );
}

/* -------------------------------------------------------------------------- */
/* Sub-cards                                                                  */
/* -------------------------------------------------------------------------- */

function promptCard(output: Output): HTMLElement {
  const p = output.enginePrompt;
  const tokenEst = Math.ceil(p.length / 4);
  const copyBtn = h("button", { class: "btn btn-primary", onclick: () => void flash(copyBtn, copy(p)) }, "Copy prompt") as HTMLButtonElement;
  return h("div", { class: "panel p-4 space-y-3" },
    h("div", { class: "flex items-center justify-between" },
      h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, `Prompt · ${output.engine.name}`),
      h("span", { class: "chip" }, `${p.length} chars · ~${tokenEst} tokens`),
    ),
    h("pre", { class: "panel-inset p-3 text-sm font-mono text-ink-100 whitespace-pre-wrap leading-relaxed" }, p),
    h("details", { class: "text-xs" },
      h("summary", { class: "cursor-pointer text-ink-300 font-mono uppercase tracking-wider" }, "8-layer breakdown"),
      h("div", { class: "grid grid-cols-1 md:grid-cols-2 gap-2 mt-2" },
        layerRow("L1 Output",      output.composed.l1_outputDeclaration),
        layerRow("L2 Subject",     output.composed.l2_subject),
        layerRow("L3 Style",       output.composed.l3_style),
        layerRow("L4 Palette",     output.composed.l4_palette),
        layerRow("L5 Technical",   output.composed.l5_technical),
        layerRow("L6 Composition", output.composed.l6_composition),
        layerRow("L7 Quality",     output.composed.l7_quality),
        layerRow("L8 Negatives",   output.composed.l8_negatives),
      ),
    ),
    h("div", { class: "flex gap-2" }, copyBtn),
  );
}

function layerRow(label: string, value: string): HTMLElement {
  return h("div", { class: "panel-inset p-2" },
    h("div", { class: "text-[10px] font-mono uppercase tracking-wider text-ink-300" }, label),
    h("div", { class: "text-sm text-ink-100 leading-snug" }, value || "—"),
  );
}

function complianceCard(issues: ReadonlyArray<ComplianceIssue>, passed: boolean): HTMLElement {
  return h("div", { class: "panel p-4 space-y-3" },
    h("div", { class: "flex items-center justify-between" },
      h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Compliance"),
      h("span", {
        class: `chip ${passed ? "severity-info" : "severity-block"}`,
      }, passed ? "cleared" : `${issues.filter((i) => i.severity === "block").length} blocking`),
    ),
    issues.length === 0
      ? h("p", { class: "text-ink-200 text-sm" }, "No issues detected.")
      : h("ul", { class: "space-y-2" },
          ...issues.map((i) => h("li", { class: `border rounded-md p-3 text-xs leading-relaxed severity-${i.severity}` },
            h("div", { class: "flex items-center gap-2 mb-1" },
              h("span", { class: "font-mono uppercase tracking-wider" }, i.severity),
              h("span", { class: "font-mono text-ink-300" }, i.category),
              h("span", { class: "font-mono" }, `"${i.term}"`),
            ),
            h("div", { class: "text-ink-100" }, i.message),
            h("div", { class: "text-ink-300 mt-1" }, "Fix: ", i.remediation),
          )),
        ),
  );
}

function northStarCard(n: NorthStarReport, state: WizardState, onChange: (s: WizardState) => void): HTMLElement {
  const rows: Array<[string, NorthStarAnswer, keyof WizardState["manual"] | null]> = [
    ["Q1. Does this serve a clear buyer need?", n.q1_buyerNeed, "q1"],
    ["Q2. Does the composition reserve copy space?", n.q2_copySpace, null],
    ["Q3. Is this different from your last 10?", n.q3_differentFromLast10, "q3"],
    ["Q4. Holds up under zoom inspection?", n.q4_zoomInspection, "q4"],
    ["Q5. Is the metadata buyer-quality?", n.q5_metadata, null],
  ];

  const verdictChip = h("span", {
    class: `chip ${n.verdict === "upload" ? "severity-info" : n.verdict === "fix" ? "severity-warn" : "severity-block"}`,
  }, `${n.verdict.toUpperCase()} · ${n.score}/5`);

  return h("div", { class: "panel p-4 space-y-3" },
    h("div", { class: "flex items-center justify-between" },
      h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "North Star test"),
      verdictChip,
    ),
    h("ul", { class: "space-y-2" },
      ...rows.map(([label, ans, manual]) => h("li", { class: "panel-inset p-3 space-y-1" },
        h("div", { class: "flex items-center justify-between gap-3" },
          h("span", { class: "text-sm text-ink-100" }, label),
          ans.auto
            ? h("span", { class: `chip ${ans.value ? "severity-info" : "severity-warn"}` }, ans.value ? "auto · pass" : "auto · fail")
            : manual
              ? h("div", { class: "flex gap-1" },
                  manualBtn("yes", state.manual[manual] === true,  () => onChange({ ...state, manual: { ...state.manual, [manual]: true } })),
                  manualBtn("no",  state.manual[manual] === false, () => onChange({ ...state, manual: { ...state.manual, [manual]: false } })),
                )
              : null,
        ),
        h("div", { class: "text-[11px] text-ink-300 leading-relaxed" }, ans.note),
      )),
    ),
  );
}

function manualBtn(label: string, active: boolean, onclick: () => void): HTMLElement {
  return h("button", {
    class: `chip ${active ? "chip-active" : ""}`,
    onclick,
  }, label);
}

function metadataCard(output: Output): HTMLElement {
  const { title, keywords, altText, tiers } = output.metadata;
  const titleBtn = h("button", { class: "btn btn-ghost", onclick: () => void flash(titleBtn, copy(title)) }, "Copy title") as HTMLButtonElement;
  const kwBtn = h("button", { class: "btn btn-ghost", onclick: () => void flash(kwBtn, copy(keywords.join(", "))) }, "Copy keywords") as HTMLButtonElement;
  const altBtn = h("button", { class: "btn btn-ghost", onclick: () => void flash(altBtn, copy(altText)) }, "Copy alt") as HTMLButtonElement;

  return h("div", { class: "panel p-4 space-y-3" },
    h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Metadata"),
    h("div", { class: "space-y-2" },
      h("div", { class: "panel-inset p-3" },
        h("div", { class: "text-[10px] font-mono uppercase tracking-wider text-ink-300" }, `Title · ${title.length} chars`),
        h("div", { class: "text-sm text-ink-100 leading-snug" }, title),
      ),
      h("div", { class: "panel-inset p-3" },
        h("div", { class: "text-[10px] font-mono uppercase tracking-wider text-ink-300" }, `Keywords · ${keywords.length} total`),
        h("div", { class: "text-sm text-ink-100 leading-snug" }, keywords.join(", ")),
      ),
      h("div", { class: "panel-inset p-3" },
        h("div", { class: "text-[10px] font-mono uppercase tracking-wider text-ink-300" }, "Alt text"),
        h("div", { class: "text-sm text-ink-100 leading-snug" }, altText),
      ),
    ),
    h("details", { class: "text-xs" },
      h("summary", { class: "cursor-pointer text-ink-300 font-mono uppercase tracking-wider" }, "Keyword tiers"),
      h("div", { class: "grid grid-cols-1 md:grid-cols-2 gap-2 mt-2" },
        tierRow("T1 · Specific",    tiers.t1_specific),
        tierRow("T2 · Style/mood",  tiers.t2_styleMood),
        tierRow("T3 · Related",     tiers.t3_related),
        tierRow("T4 · Broad",       tiers.t4_broad),
      ),
    ),
    h("div", { class: "flex flex-wrap gap-2" }, titleBtn, kwBtn, altBtn),
  );
}

function tierRow(label: string, arr: ReadonlyArray<string>): HTMLElement {
  return h("div", { class: "panel-inset p-2" },
    h("div", { class: "text-[10px] font-mono uppercase tracking-wider text-ink-300" }, `${label} · ${arr.length}`),
    h("div", { class: "text-xs text-ink-100 leading-snug" }, arr.join(", ") || "—"),
  );
}

function exportsCard(exports: ReadonlyArray<PlatformExport>): HTMLElement {
  return h("div", { class: "panel p-4 space-y-3" },
    h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Platform exports"),
    h("div", { class: "grid grid-cols-1 md:grid-cols-2 gap-2" },
      ...exports.map((ex) => {
        const csv = `${ex.csvHeader}\n${ex.csvRow}`;
        const btn = h("button", { class: "btn btn-ghost text-[10px]", onclick: () => void flash(btn, copy(csv)) }, "Copy CSV") as HTMLButtonElement;
        const dl = h("button", { class: "btn btn-ghost text-[10px]", onclick: () => download(`${ex.platform}.csv`, csv, "text/csv") }, ".csv");
        return h("div", { class: "panel-inset p-3 space-y-2" },
          h("div", { class: "flex items-center justify-between" },
            h("span", { class: "text-sm text-ink-100 capitalize" }, ex.platform.replace("-", " ")),
            h("div", { class: "flex gap-1" }, btn, dl),
          ),
          h("pre", { class: "text-[11px] font-mono text-ink-200 whitespace-pre-wrap leading-snug" }, `${ex.csvHeader}\n${ex.csvRow}`),
        );
      }),
    ),
  );
}

function postPipelineCard(output: Output): HTMLElement {
  return h("div", { class: "panel p-4 space-y-3" },
    h("h3", { class: "font-mono text-[11px] uppercase tracking-[0.2em] text-ink-300" }, "Post-generation pipeline"),
    h("ol", { class: "space-y-1.5 text-sm text-ink-100" },
      ...output.postPipeline.map((s) => h("li", { class: "flex gap-3" },
        h("span", { class: "font-mono text-gold-400 shrink-0" }, `${s.step}.`),
        h("span", {},
          h("span", { class: "text-ink-100" }, `${s.name}. `),
          h("span", { class: "text-ink-300" }, s.detail),
        ),
      )),
    ),
    h("div", { class: "panel-inset p-3 text-xs text-ink-200" },
      h("strong", { class: "text-ink-100" }, "Resolution: "),
      `${output.resolution.source}. ${output.resolution.action}. ${output.resolution.notes}`,
    ),
  );
}

/* -------------------------------------------------------------------------- */

async function flash(btn: HTMLButtonElement, work: Promise<unknown>): Promise<void> {
  const prev = btn.textContent ?? "";
  try {
    await work;
    btn.textContent = "copied";
    setTimeout(() => { btn.textContent = prev; }, 1200);
  } catch {
    btn.textContent = "failed";
    setTimeout(() => { btn.textContent = prev; }, 1200);
  }
}

function downloadBundle(output: Output): void {
  const json = JSON.stringify({
    prompt: output.enginePrompt,
    engine: output.engine.id,
    brief: output.brief,
    composed: output.composed,
    compliance: output.compliance,
    northStar: output.northStar,
    metadata: output.metadata,
    iptc: output.iptc,
    postPipeline: output.postPipeline,
    resolution: output.resolution,
    exports: output.exports,
  }, null, 2);
  download("stockwright-bundle.json", json, "application/json");
}
