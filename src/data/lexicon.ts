/**
 * Material-science, optics, and color vocabulary — the senior-engineer lexicon.
 *
 * These are the terms that consistently lift output quality past "AI plastic"
 * because they map to real physical phenomena that diffusion models have
 * learned from photographic training data.
 */

export const MATERIAL_PHYSICS = {
  subsurfaceScattering: {
    label: "subsurface scattering",
    appliesTo: ["marble", "ceramic glaze", "leaves", "wax", "skin", "milk", "honey"],
    promptFragment: "subsurface scattering on translucent surfaces",
    why: "Light penetrates and re-emerges, giving translucent materials their characteristic glow.",
  },
  fresnelRim: {
    label: "Fresnel rim light",
    appliesTo: ["glass", "ceramic", "polished metal", "water"],
    promptFragment: "Fresnel rim highlight at glancing angles",
    why: "Reflectance increases at oblique angles — the bright edge on a curved glass.",
  },
  anisotropicHighlight: {
    label: "anisotropic highlight",
    appliesTo: ["brushed metal", "hair", "silk", "vinyl records"],
    promptFragment: "anisotropic streak highlights",
    why: "Directional surface microstructure produces stretched highlights, not round ones.",
  },
} as const;

export const OPTICAL_IMPERFECTIONS = {
  halation: {
    label: "halation",
    promptFragment: "soft halation on highlights",
    why: "Light bleeding around bright sources — analogue film characteristic.",
  },
  peripheralVignetting: {
    label: "peripheral vignetting",
    promptFragment: "subtle peripheral vignetting",
    why: "Lens corners darker than center — fights AI's perfect-exposure look.",
  },
  chromaticAberration: {
    label: "chromatic aberration",
    promptFragment: "faint chromatic aberration on high-contrast edges",
    why: "Color fringing on edges — proves real glass was used.",
  },
  microGrain: {
    label: "micro grain",
    promptFragment: "fine analog film grain texture",
    why: "Buyers actively reject 'Midjourney gloss' — grain signals authenticity.",
  },
  causticLight: {
    label: "caustic light",
    promptFragment: "faint caustic light pattern",
    why: "Refracted/reflected light forming bright curves on adjacent surfaces.",
  },
} as const;

export const KELVIN_PRESETS: ReadonlyArray<{ label: string; kelvin: number; note: string }> = [
  { label: "Candle / firelight", kelvin: 1900, note: "Warm intimate" },
  { label: "Tungsten interior", kelvin: 3200, note: "Indoor incandescent" },
  { label: "Warm window (north-facing)", kelvin: 4200, note: "Editorial sweet spot" },
  { label: "Neutral daylight", kelvin: 5000, note: "Balanced soft light" },
  { label: "Overcast daylight", kelvin: 6500, note: "Even cool diffuse" },
  { label: "Open shade / blue hour", kelvin: 7500, note: "Cool moody" },
];

export const APERTURE_PRESETS: ReadonlyArray<{ label: string; value: string; note: string }> = [
  { label: "Wide / shallow DOF", value: "f/1.8", note: "Strong bokeh" },
  { label: "Portrait standard", value: "f/2.8", note: "Subject isolated" },
  { label: "Macro standard", value: "f/4.5", note: "Hero macro" },
  { label: "Detail-preserving", value: "f/8", note: "Background readable" },
  { label: "Maximum DOF", value: "f/11", note: "Everything sharp" },
];

export const FOCAL_LENGTH_PRESETS: ReadonlyArray<{ label: string; value: string; note: string }> = [
  { label: "Wide environmental", value: "35mm", note: "Context shots" },
  { label: "Standard editorial", value: "50mm", note: "Natural perspective" },
  { label: "Portrait", value: "85mm", note: "Subject compression" },
  { label: "Macro", value: "105mm macro", note: "Close-up detail" },
  { label: "Long compression", value: "200mm", note: "Telephoto compression" },
];

export const COPY_SPACE_RULE = {
  microstockMinimum: 30,
  recommended: 70,
  why: "Buyers need room for headlines, copy, or product overlay. The 70/30 rule is non-negotiable for editorial use.",
};
