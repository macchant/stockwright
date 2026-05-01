/**
 * Platform export specifications. Each microstock platform expects a specific
 * CSV header layout for batch metadata upload. Getting this wrong = rejected
 * batch.
 *
 * These specs reflect 2026 schemas; tweak when a platform changes its template.
 */

export interface PlatformSpec {
  readonly id: "adobe" | "freepik" | "pond5" | "creative-fabrica" | "shutterstock";
  readonly name: string;
  readonly csvHeader: ReadonlyArray<string>;
  readonly maxKeywords: number;
  readonly maxTitleChars: number;
  readonly notes: string;
}

export const PLATFORMS: ReadonlyArray<PlatformSpec> = [
  {
    id: "adobe",
    name: "Adobe Stock",
    csvHeader: ["Filename", "Title", "Keywords", "Category", "Releases"],
    maxKeywords: 49,
    maxTitleChars: 70,
    notes:
      "Order of keywords matters. First 5 weighted heaviest in search. Always check the AI disclosure box on upload.",
  },
  {
    id: "freepik",
    name: "Freepik",
    csvHeader: ["filename", "title", "keywords", "prompt"],
    maxKeywords: 50,
    maxTitleChars: 100,
    notes:
      "Includes the prompt column for AI provenance. UI/web designer audience prefers utility-driven titles.",
  },
  {
    id: "pond5",
    name: "Pond5",
    csvHeader: ["filename", "title", "description", "keywords"],
    maxKeywords: 50,
    maxTitleChars: 100,
    notes: "50% commission — best per-asset earnings. Description field is required and indexed.",
  },
  {
    id: "creative-fabrica",
    name: "Creative Fabrica",
    csvHeader: ["filename", "name", "description", "tags"],
    maxKeywords: 30,
    maxTitleChars: 80,
    notes: "Pattern/craft market. POD crossover. Tags use commas; titles read as product names.",
  },
  {
    id: "shutterstock",
    name: "Shutterstock",
    csvHeader: ["Filename", "Description", "Keywords", "Categories"],
    maxKeywords: 50,
    maxTitleChars: 200,
    notes:
      "Description field is what they call 'title' elsewhere. Two categories required (primary, secondary).",
  },
];

const PLATFORM_BY_ID = new Map(PLATFORMS.map((p) => [p.id, p]));

export function platformById(id: string): PlatformSpec | undefined {
  return PLATFORM_BY_ID.get(id as PlatformSpec["id"]);
}
