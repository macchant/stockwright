/**
 * Compliance gate — scans the brief and metadata for terms that risk IP/brand
 * violations, account suspension, or low acceptance rates.
 *
 * Adobe scans metadata automatically. Three IP strikes = permanent ban. The
 * gate's job is to catch the obvious slips before upload.
 */

import type { Brief, ComplianceIssue, ComplianceReport, Metadata } from "@/types/schema";
import { BANNED_TERMS, KEYWORD_ANTIPATTERNS } from "@/data/banned";

export interface ComplianceInput {
  readonly brief: Brief;
  readonly metadata?: Metadata;
}

export function checkCompliance({ brief, metadata }: ComplianceInput): ComplianceReport {
  const issues: ComplianceIssue[] = [];

  /* ----- 1. Scan brief text fields for banned terms ----- */
  const haystack = [
    brief.subject,
    brief.style,
    brief.mood,
    brief.composition,
    brief.notes,
    ...(metadata ? [metadata.title, metadata.altText, ...metadata.keywords] : []),
  ]
    .join(" \n ")
    .toLowerCase();

  for (const banned of BANNED_TERMS) {
    if (containsTerm(haystack, banned.term)) {
      issues.push({
        severity: banned.severity,
        category: banned.category,
        term: banned.term,
        message: `"${banned.term}" detected — ${banned.category} reference.`,
        remediation: banned.suggestion,
      });
    }
  }

  /* ----- 2. Spammy / low-value keyword warnings ----- */
  if (metadata) {
    for (const anti of KEYWORD_ANTIPATTERNS) {
      if (metadata.keywords.some((k) => k.toLowerCase().includes(anti))) {
        issues.push({
          severity: "warn",
          category: "spam",
          term: anti,
          message: `"${anti}" is a low-value keyword that hurts acceptance.`,
          remediation: "Replace with a specific commercial-intent keyword (e.g. 'copy space', 'wellness', 'editorial').",
        });
      }
    }

    /* ----- 3. AI disclosure reminder ----- */
    issues.push({
      severity: "info",
      category: "ai-disclosure",
      term: "AI disclosure",
      message: "Remember to check the 'Created using generative AI tools' box on upload.",
      remediation: "Failing to disclose AI on every upload causes immediate account suspension.",
    });
  }

  /* ----- 4. Per-niche spam guard: too many variations of same concept ----- */
  // (Variation tracking lives in the UI layer via localStorage; the rule here
  //  is a static one — flag obvious repetition within the metadata itself.)
  if (metadata) {
    const lowercase = metadata.keywords.map((k) => k.toLowerCase());
    const set = new Set(lowercase);
    if (set.size < lowercase.length) {
      issues.push({
        severity: "warn",
        category: "spam",
        term: "duplicate keywords",
        message: "Duplicate keywords detected — Adobe penalises these.",
        remediation: "Each keyword must be unique. Drop the repeats.",
      });
    }
  }

  const blocking = issues.filter((i) => i.severity === "block");
  return { passed: blocking.length === 0, issues };
}

/* --------------------------------------------------------------------------
 * Word-boundary matching — avoid false positives like "appliance" matching "apple".
 * -------------------------------------------------------------------------- */

function containsTerm(haystack: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
  return re.test(haystack);
}
