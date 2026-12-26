export const MATERIAL_CLASSES = ["Metal", "Polymer", "Ceramic", "Composite"] as const;
export type MaterialClass = (typeof MATERIAL_CLASSES)[number];
export const STRENGTH_BASES = ["yield", "tensile", "flexural"] as const;
export type StrengthBasis = (typeof STRENGTH_BASES)[number];

export const CLASS_COLORS: Record<MaterialClass, string> = { Metal: "#5B8DD6", Polymer: "#34B27B", Ceramic: "#E0A038", Composite: "#A56BC9" };
export const EXCLUDED_COLOR = "#8793A5";
export const WINNER_COLOR = "#F0647A";

export type PropKey = "density" | "modulus" | "strength" | "cost" | "costVol";
export interface Property { key: PropKey; label: string; unit: string; symbol: string }
export const PROPERTIES: Record<PropKey, Property> = {
  density: { key: "density", label: "Density", unit: "Mg/m³", symbol: "ρ" },
  modulus: { key: "modulus", label: "Young's modulus", unit: "GPa", symbol: "E" },
  strength: { key: "strength", label: "Strength", unit: "MPa", symbol: "σy" },
  cost: { key: "cost", label: "Cost per kg", unit: "USD/kg", symbol: "Cm" },
  costVol: { key: "costVol", label: "Cost per volume", unit: "USD/L", symbol: "Cv" },
};
export const PROP_KEYS = Object.keys(PROPERTIES) as PropKey[];
export const axisLabel = (k: PropKey): string => `${PROPERTIES[k].label} (${PROPERTIES[k].unit})`;
