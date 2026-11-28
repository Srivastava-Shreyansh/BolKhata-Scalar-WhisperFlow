import type {
  AmbiguityKind,
  RateBadge,
  RememberedRate,
  RowStatus,
} from "@/types/parser";

export interface RateResolution {
  unitRate: number;
  lineTotal: number;
  status: RowStatus;
  rateBadge: RateBadge;
  ambiguityKind?: AmbiguityKind;
  ambiguityPrompt?: string;
  alternativeTotal?: number;
  alternativeUnitRate?: number;
  suggestedRateToSave?: {
    itemName: string;
    rate: number;
    unit: string;
  };
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Implements the PRD §6 rate-memory disambiguation matrix deterministically.
 */
export function resolveRateDisambiguation(params: {
  itemName: string;
  displayName: string;
  quantity: number;
  unit: string;
  spokenNumber: number | null;
  hasExplicitRateWord: boolean;
  rateMemory: Record<string, RememberedRate>;
}): RateResolution {
  const {
    itemName,
    displayName,
    quantity,
    unit,
    spokenNumber,
    hasExplicitRateWord,
    rateMemory,
  } = params;

  const remembered = rateMemory[itemName.toLowerCase()];

  // Case A: Shopkeeper omitted price, but item has a remembered rate
  if (spokenNumber === null) {
    if (remembered) {
      const unitRate = remembered.lastRate;
      const lineTotal = roundMoney(unitRate * quantity);
      return {
        unitRate,
        lineTotal,
        status: "confirmed",
        rateBadge: "rate-remembered",
      };
    }

    return {
      unitRate: 0,
      lineTotal: 0,
      status: "amber",
      rateBadge: "rate-uncertain",
      ambiguityKind: "missing-price",
      ambiguityPrompt: `${displayName} ka rate/price kitna hai?`,
    };
  }

  // Case 1: Explicit rate word ("ka", "@", "rupaye kilo", "per")
  if (hasExplicitRateWord) {
    const unitRate = roundMoney(spokenNumber);
    const lineTotal = roundMoney(unitRate * quantity);

    if (remembered && Math.abs(remembered.lastRate - unitRate) > 0.01) {
      return {
        unitRate,
        lineTotal,
        status: "amber",
        rateBadge: "rate-conflict",
        ambiguityKind: "rate-conflict",
        ambiguityPrompt: `Rate changed to ₹${unitRate}/${unit} (was ₹${remembered.lastRate}) — update?`,
        alternativeUnitRate: remembered.lastRate,
        alternativeTotal: roundMoney(remembered.lastRate * quantity),
        suggestedRateToSave: { itemName, rate: unitRate, unit },
      };
    }

    return {
      unitRate,
      lineTotal,
      status: "confirmed",
      rateBadge: remembered ? "rate-remembered" : "rate-saved",
      suggestedRateToSave: remembered ? undefined : { itemName, rate: unitRate, unit },
    };
  }

  // Case 2: First time item, no rate word, quantity === 1 -> unambiguous line total
  if (!remembered && quantity === 1) {
    const lineTotal = roundMoney(spokenNumber);
    return {
      unitRate: lineTotal,
      lineTotal,
      status: "confirmed",
      rateBadge: "none",
    };
  }

  // Case 3 & 4: Remembered rate exists
  if (remembered) {
    const expectedTotal = roundMoney(remembered.lastRate * quantity);
    if (Math.abs(spokenNumber - expectedTotal) <= 0.01) {
      return {
        unitRate: remembered.lastRate,
        lineTotal: expectedTotal,
        status: "confirmed",
        rateBadge: "rate-remembered",
      };
    }

    const impliedUnitRate = roundMoney(spokenNumber / quantity);
    return {
      unitRate: impliedUnitRate,
      lineTotal: roundMoney(spokenNumber),
      status: "amber",
      rateBadge: "rate-conflict",
      ambiguityKind: "rate-conflict",
      ambiguityPrompt: `Rate changed to ₹${impliedUnitRate}/${unit} (was ₹${remembered.lastRate}) — update?`,
      alternativeUnitRate: impliedUnitRate,
      alternativeTotal: roundMoney(spokenNumber),
      suggestedRateToSave: { itemName, rate: impliedUnitRate, unit },
    };
  }

  // Case 5: Never seen before, quantity > 1, no explicit rate word -> flag amber
  const totalIfLineTotal = roundMoney(spokenNumber);
  const totalIfUnitRate = roundMoney(spokenNumber * quantity);
  return {
    unitRate: roundMoney(spokenNumber / quantity),
    lineTotal: totalIfLineTotal,
    status: "amber",
    rateBadge: "rate-uncertain",
    ambiguityKind: "total-vs-rate",
    ambiguityPrompt: `₹${totalIfLineTotal} total ya ₹${spokenNumber}/${unit} (₹${totalIfUnitRate})?`,
    alternativeTotal: totalIfUnitRate,
    alternativeUnitRate: spokenNumber,
  };
}
