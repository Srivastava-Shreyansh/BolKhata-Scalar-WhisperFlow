export interface KiranaItemDef {
  canonical: string;
  displayName: string;
  defaultUnit: string;
  aliases: string[];
}

const KIRANA_ITEMS: KiranaItemDef[] = [
  { canonical: "chini", displayName: "Chini", defaultUnit: "kg", aliases: ["chini", "cheeni", "sugar", "shakkar"] },
  { canonical: "tel", displayName: "Tel", defaultUnit: "L", aliases: ["tel", "oil", "refined", "mustard oil", "sarson"] },
  { canonical: "namak", displayName: "Namak", defaultUnit: "packet", aliases: ["namak", "salt", "tata salt"] },
  { canonical: "atta", displayName: "Atta", defaultUnit: "kg", aliases: ["atta", "aata", "flour", "gehu"] },
  { canonical: "chawal", displayName: "Chawal", defaultUnit: "kg", aliases: ["chawal", "rice", "basmati"] },
  { canonical: "dal", displayName: "Dal", defaultUnit: "kg", aliases: ["dal", "daal", "toor", "arhar", "moong", "masoor"] },
  { canonical: "chai", displayName: "Chai Patti", defaultUnit: "packet", aliases: ["chai", "tea", "patti", "chai patti"] },
  { canonical: "doodh", displayName: "Doodh", defaultUnit: "L", aliases: ["doodh", "dudh", "milk"] },
  { canonical: "biscuit", displayName: "Biscuit", defaultUnit: "packet", aliases: ["biscuit", "biskut", "parle"] },
  { canonical: "sabun", displayName: "Sabun", defaultUnit: "pcs", aliases: ["sabun", "soap", "lifebuoy", "lux"] },
  { canonical: "shampoo", displayName: "Shampoo", defaultUnit: "packet", aliases: ["shampoo", "pouch"] },
  { canonical: "maggi", displayName: "Maggi", defaultUnit: "packet", aliases: ["maggi", "noodles"] },
  { canonical: "masala", displayName: "Masala", defaultUnit: "packet", aliases: ["masala", "garam masala"] },
  { canonical: "haldi", displayName: "Haldi", defaultUnit: "packet", aliases: ["haldi", "turmeric"] },
  { canonical: "mirch", displayName: "Mirch", defaultUnit: "packet", aliases: ["mirch", "mirchi", "chilli"] },
  { canonical: "jeera", displayName: "Jeera", defaultUnit: "packet", aliases: ["jeera", "jira", "cumin"] },
  { canonical: "ghee", displayName: "Ghee", defaultUnit: "dabba", aliases: ["ghee"] },
  { canonical: "butter", displayName: "Butter", defaultUnit: "packet", aliases: ["butter", "makkhan", "amul"] },
  { canonical: "paneer", displayName: "Paneer", defaultUnit: "packet", aliases: ["paneer"] },
  { canonical: "bread", displayName: "Bread", defaultUnit: "packet", aliases: ["bread", "pav"] },
  { canonical: "anda", displayName: "Anda", defaultUnit: "pcs", aliases: ["anda", "ande", "egg", "eggs"] },
  { canonical: "coffee", displayName: "Coffee", defaultUnit: "packet", aliases: ["coffee"] },
  { canonical: "surf", displayName: "Surf / Detergent", defaultUnit: "packet", aliases: ["surf", "detergent", "rin", "tide"] },
  { canonical: "toothpaste", displayName: "Toothpaste", defaultUnit: "pcs", aliases: ["toothpaste", "colgate", "paste"] },
  { canonical: "besan", displayName: "Besan", defaultUnit: "kg", aliases: ["besan"] },
  { canonical: "suji", displayName: "Suji", defaultUnit: "kg", aliases: ["suji", "sooji", "rava"] },
  { canonical: "maida", displayName: "Maida", defaultUnit: "kg", aliases: ["maida"] },
  { canonical: "poha", displayName: "Poha", defaultUnit: "kg", aliases: ["poha"] },
  { canonical: "gud", displayName: "Gud", defaultUnit: "kg", aliases: ["gud", "jaggery"] },
  { canonical: "cold drink", displayName: "Cold Drink", defaultUnit: "bottle", aliases: ["cold drink", "cola", "coke", "pepsi"] },
];

const ALIAS_LOOKUP = new Map<string, KiranaItemDef>();
for (const item of KIRANA_ITEMS) {
  for (const alias of item.aliases) {
    ALIAS_LOOKUP.set(alias.toLowerCase(), item);
  }
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

export function isKnownKiranaAlias(rawName: string): boolean {
  return ALIAS_LOOKUP.has(rawName.trim().toLowerCase());
}

export function lookupKiranaItem(rawName: string): {
  canonical: string;
  displayName: string;
  defaultUnit: string;
} {
  const cleaned = rawName.trim().toLowerCase();
  const known = ALIAS_LOOKUP.get(cleaned);
  if (known) {
    return {
      canonical: known.canonical,
      displayName: known.displayName,
      defaultUnit: known.defaultUnit,
    };
  }

  // Fuzzy phonetic tolerance for rushed Wispr Flow transcriptions (e.g. cheenee -> chini, namuk -> namak)
  if (cleaned.length >= 4) {
    const maxDist = cleaned.length >= 6 ? 2 : 1;
    let bestDef: KiranaItemDef | null = null;
    let bestDist = maxDist + 1;

    for (const [alias, def] of ALIAS_LOOKUP.entries()) {
      if (Math.abs(alias.length - cleaned.length) > maxDist) continue;
      const dist = levenshtein(cleaned, alias);
      if (dist < bestDist) {
        bestDist = dist;
        bestDef = def;
      }
    }

    if (bestDef) {
      return {
        canonical: bestDef.canonical,
        displayName: bestDef.displayName,
        defaultUnit: bestDef.defaultUnit,
      };
    }
  }

  const displayName = cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    canonical: cleaned,
    displayName: displayName || "Item",
    defaultUnit: "pcs",
  };
}
