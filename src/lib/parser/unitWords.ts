const UNIT_ALIASES: Record<string, string> = {
  kg: "kg",
  kgs: "kg",
  kilo: "kg",
  kilogram: "kg",
  kilograms: "kg",

  g: "g",
  gm: "g",
  gms: "g",
  gram: "g",
  grams: "g",

  l: "L",
  ltr: "L",
  ltrs: "L",
  litre: "L",
  litres: "L",
  liter: "L",
  liters: "L",

  ml: "ml",

  packet: "packet",
  packets: "packet",
  pkt: "packet",
  pkts: "packet",
  pouch: "packet",

  piece: "pcs",
  pieces: "pcs",
  pc: "pcs",
  pcs: "pcs",
  nag: "pcs",

  dabba: "dabba",
  dabbe: "dabba",
  box: "dabba",
  tin: "dabba",

  bottle: "bottle",
  bottles: "bottle",
  botol: "bottle",

  dozen: "dozen",
  darjan: "dozen",
};

export function normalizeUnit(token: string): string | null {
  const key = token.trim().toLowerCase();
  return UNIT_ALIASES[key] ?? null;
}

export function isUnitWord(token: string): boolean {
  return normalizeUnit(token) !== null;
}
