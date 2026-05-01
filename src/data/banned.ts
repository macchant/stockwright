/**
 * Compliance dictionary. Anything matched here causes the compliance gate to
 * raise an issue. Categories let the UI explain *why* something is risky.
 *
 * NOTE: this is intentionally non-exhaustive. The goal is to catch the most
 * common slips, not to replace the user's own judgment. The legal shield is
 * "do not name real entities" — we surface the obvious ones.
 */

export interface BannedTerm {
  readonly term: string;
  readonly category: "artist" | "brand" | "person" | "character";
  readonly severity: "block" | "warn";
  readonly suggestion: string;
}

/* Artists — naming any of these in metadata is high-risk for IP rejection. */
const ARTISTS: ReadonlyArray<BannedTerm> = [
  "van gogh",
  "picasso",
  "monet",
  "klimt",
  "warhol",
  "banksy",
  "basquiat",
  "frida kahlo",
  "dali",
  "matisse",
  "renoir",
  "michelangelo",
  "leonardo da vinci",
  "rembrandt",
  "kandinsky",
  "rothko",
  "pollock",
  "hokusai",
  "ansel adams",
  "annie leibovitz",
  "richard avedon",
  "wes anderson",
  "studio ghibli",
  "miyazaki",
  "tim burton",
].map((term) => ({
  term,
  category: "artist" as const,
  severity: "block" as const,
  suggestion: `Replace "${term}" with the visual qualities you want — e.g. "loose gestural brushwork, post-impressionist palette."`,
}));

/* Brands & corporations. */
const BRANDS: ReadonlyArray<BannedTerm> = [
  "nike",
  "adidas",
  "apple",
  "iphone",
  "macbook",
  "samsung",
  "google",
  "microsoft",
  "coca cola",
  "pepsi",
  "starbucks",
  "mcdonalds",
  "louis vuitton",
  "gucci",
  "chanel",
  "rolex",
  "ferrari",
  "porsche",
  "tesla",
  "instagram",
  "facebook",
  "tiktok",
  "twitter",
].map((term) => ({
  term,
  category: "brand" as const,
  severity: "block" as const,
  suggestion: `Remove "${term}" — describe the generic object instead (e.g. "athletic running shoe", "luxury handbag").`,
}));

/* Real people. */
const PEOPLE: ReadonlyArray<BannedTerm> = [
  "elon musk",
  "trump",
  "obama",
  "biden",
  "taylor swift",
  "beyonce",
  "kanye",
  "rihanna",
  "drake",
  "kardashian",
  "messi",
  "ronaldo",
  "lebron",
].map((term) => ({
  term,
  category: "person" as const,
  severity: "block" as const,
  suggestion: `Remove "${term}" — describe an anonymous figure with similar attributes instead.`,
}));

/* Fictional characters / IP. */
const CHARACTERS: ReadonlyArray<BannedTerm> = [
  "spider-man",
  "spiderman",
  "batman",
  "superman",
  "mickey mouse",
  "donald duck",
  "harry potter",
  "darth vader",
  "yoda",
  "pikachu",
  "pokemon",
  "mario",
  "sonic",
  "barbie",
  "lego",
  "minion",
  "shrek",
  "hello kitty",
].map((term) => ({
  term,
  category: "character" as const,
  severity: "block" as const,
  suggestion: `Remove "${term}" — describe a generic character with similar visual traits instead.`,
}));

export const BANNED_TERMS: ReadonlyArray<BannedTerm> = [
  ...ARTISTS,
  ...BRANDS,
  ...PEOPLE,
  ...CHARACTERS,
];

/**
 * Spammy / low-value keyword phrases that hurt acceptance rates if stuffed
 * into metadata. These are warnings, not blocks.
 */
export const KEYWORD_ANTIPATTERNS: ReadonlyArray<string> = [
  "the best",
  "amazing",
  "beautiful",
  "stunning",
  "awesome",
  "perfect",
  "high quality",
  "trending",
  "viral",
  "popular",
];
