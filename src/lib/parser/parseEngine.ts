import type {
  ParsedLineItem,
  ParsedResult,
  RememberedRate,
} from "@/types/parser";
import { resolveNumberSequences } from "./numberWords";
import { normalizeUnit } from "./unitWords";
import { lookupKiranaItem } from "./itemDictionary";
import { resolveRateDisambiguation } from "./rateMemory";
import { classifyNonItemIntent } from "./intentResolver";

const FILLER_WORDS = new Set([
  "aur",
  "and",
  "bhi",
  "ek",
  "to",
  "yaar",
  "bhai",
  "please",
  "rupaye",
  "rupees",
  "rs",
  "inr",
  "mein",
  "me",
  "de",
  "do",
  "dena",
  "lena",
  "likh",
  "jod",
  "kar",
]);

const RATE_CUE_WORDS = new Set(["ka", "ki", "ke", "@", "per", "prati", "rate", "bhav"]);

const CORRECTION_PREFIX_RE = /^(?:nahi|nai|nhi|sorry|galat(?:\s+ho\s+gaya)?)\b/i;
const REMOVAL_RE = /\b(?:hata\s*do|hatao|cancel|nikal\s*do|galat\s*ho\s*gaya|remove|delete)\b/i;

function computeRunningTotal(items: ParsedLineItem[]): number {
  const total = items
    .filter((row) => row.status !== "corrected" && row.status !== "removed")
    .reduce((sum, row) => sum + row.lineTotal, 0);
  return Math.round(total * 100) / 100;
}

function makeRowId(index: number): string {
  return `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

interface ExtractedItemSegment {
  itemName: string;
  displayName: string;
  quantity: number;
  unit: string;
  spokenNumber: number | null;
  hasExplicitRateWord: boolean;
}

function extractItemFromSegment(segment: string): ExtractedItemSegment | null {
  const rawTokens = segment
    .replace(/[₹]/g, " ")
    .replace(/\bkar\s*do\b/gi, " ")
    .replace(/^(?:nahi|nai|nhi|sorry)\b/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawTokens.length === 0) return null;

  const seq = resolveNumberSequences(rawTokens);

  let quantity: number | null = null;
  let unit: string | null = null;
  let spokenNumber: number | null = null;
  let hasExplicitRateWord = false;
  const itemWords: string[] = [];

  for (let i = 0; i < seq.length; i++) {
    const tok = seq[i];

    if (typeof tok === "number") {
      const nextTok = i + 1 < seq.length ? seq[i + 1] : null;
      const nextIsUnit = typeof nextTok === "string" && normalizeUnit(nextTok) !== null;

      if (quantity === null && (nextIsUnit || itemWords.length === 0)) {
        // Leading number before item/unit is quantity, UNLESS it's the only number after itemWords
        quantity = tok;
      } else {
        spokenNumber = tok;
      }
      continue;
    }

    const lower = tok.toLowerCase();
    const normalizedUnit = normalizeUnit(lower);
    if (normalizedUnit) {
      if (unit === null) unit = normalizedUnit;
      // "rupaye kilo" after a number indicates explicit rate
      if (i > 0 && typeof seq[i - 1] === "number" && itemWords.length > 0) {
        hasExplicitRateWord = true;
      }
      continue;
    }

    if (RATE_CUE_WORDS.has(lower)) {
      hasExplicitRateWord = true;
      continue;
    }

    if (FILLER_WORDS.has(lower)) {
      continue;
    }

    itemWords.push(lower);
  }

  // Handle "<item> <price>" where quantity was omitted -> quantity=1, spokenNumber=price
  if (itemWords.length === 0 && spokenNumber === null && quantity === null) {
    return null;
  }

  if (itemWords.length === 0) {
    // Pure correction like "nahi 15 kar do"
    const onlyNum = spokenNumber ?? quantity;
    if (onlyNum === null) return null;
    return {
      itemName: "",
      displayName: "",
      quantity: 1,
      unit: "pcs",
      spokenNumber: onlyNum,
      hasExplicitRateWord,
    };
  }

  // If a single number appeared BEFORE itemWords without a unit, e.g. "2 chini" with no price
  // vs "chini 20" (number after itemWords -> price!)
  const resolvedQty = quantity ?? 1;
  const itemMeta = lookupKiranaItem(itemWords.join(" "));

  return {
    itemName: itemMeta.canonical,
    displayName: itemMeta.displayName,
    quantity: resolvedQty,
    unit: unit ?? itemMeta.defaultUnit,
    spokenNumber,
    hasExplicitRateWord,
  };
}

function splitIntoClauses(transcript: string): string[] {
  return transcript
    .split(/[,;\n]+|\s+\baur\b\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface ParseOptions {
  rateMemory?: Record<string, RememberedRate>;
  existingItems?: ParsedLineItem[];
}

/**
 * Deterministic BolKhata Hinglish parser.
 * Zero network calls, zero LLM calls. Safe to run client-side or server-side.
 */
export function parseTranscript(
  transcript: string,
  options: ParseOptions = {}
): ParsedResult {
  const rawTranscript = transcript.trim();
  const rateMemory = options.rateMemory ?? {};
  const workingItems: ParsedLineItem[] = (options.existingItems ?? []).map((item) => ({ ...item }));

  if (!rawTranscript || /^[\s.,!?-]+$/.test(rawTranscript)) {
    return {
      rawTranscript,
      intent: "unresolved",
      items: workingItems,
      runningTotal: computeRunningTotal(workingItems),
      uncertainFieldIds: workingItems.filter((i) => i.status === "amber").map((i) => i.id),
      errorMessage: "Awaaz saaf nahi aayi, dobara boliye",
    };
  }

  // Check if entire utterance is a non-item command (payment, udhaar, split, repayment, hisab)
  const nonItem = classifyNonItemIntent(rawTranscript);
  if (nonItem) {
    return {
      rawTranscript,
      intent: nonItem.intent,
      items: workingItems,
      runningTotal: computeRunningTotal(workingItems),
      uncertainFieldIds: workingItems.filter((i) => i.status === "amber").map((i) => i.id),
      payment: nonItem.payment,
      repayment: nonItem.repayment,
      hisabQuery: nonItem.hisabQuery,
    };
  }

  const clauses = splitIntoClauses(rawTranscript);
  let matchedAnyItemAction = false;
  let hadCorrection = false;

  for (let idx = 0; idx < clauses.length; idx++) {
    const clause = clauses[idx];

    // Removal phrase: "hata do", "cancel", "namak hata do", "galat ho gaya"
    if (REMOVAL_RE.test(clause)) {
      const cleanedTarget = clause.replace(REMOVAL_RE, "").trim().toLowerCase();
      const targetLookup = cleanedTarget ? lookupKiranaItem(cleanedTarget).canonical : "";

      for (let j = workingItems.length - 1; j >= 0; j--) {
        const row = workingItems[j];
        if (row.status === "corrected" || row.status === "removed") continue;
        if (!targetLookup || row.itemName === targetLookup) {
          row.status = "removed";
          matchedAnyItemAction = true;
          hadCorrection = true;
          break;
        }
      }
      continue;
    }

    const isCorrection = CORRECTION_PREFIX_RE.test(clause);
    const extracted = extractItemFromSegment(clause);
    if (!extracted) continue;

    if (isCorrection) {
      let targetIdx = -1;
      for (let j = workingItems.length - 1; j >= 0; j--) {
        const row = workingItems[j];
        if (row.status === "corrected" || row.status === "removed") continue;
        if (!extracted.itemName || row.itemName === extracted.itemName) {
          targetIdx = j;
          break;
        }
      }

      if (targetIdx >= 0) {
        const prev = workingItems[targetIdx];
        prev.status = "corrected";
        const effectiveItem = extracted.itemName || prev.itemName;
        const effectiveDisplay = extracted.displayName || prev.displayName;
        const effectiveQty = extracted.itemName ? extracted.quantity : prev.quantity;
        const effectiveUnit = extracted.itemName ? extracted.unit : prev.unit;

        const resolution = resolveRateDisambiguation({
          itemName: effectiveItem,
          displayName: effectiveDisplay,
          quantity: effectiveQty,
          unit: effectiveUnit,
          spokenNumber: extracted.spokenNumber,
          hasExplicitRateWord: extracted.hasExplicitRateWord,
          rateMemory,
        });

        workingItems.push({
          id: makeRowId(idx),
          itemName: effectiveItem,
          displayName: effectiveDisplay,
          quantity: effectiveQty,
          unit: effectiveUnit,
          unitRate: resolution.unitRate,
          lineTotal: resolution.lineTotal,
          status: resolution.status,
          rateBadge: resolution.rateBadge,
          ambiguityKind: resolution.ambiguityKind,
          ambiguityPrompt: resolution.ambiguityPrompt,
          alternativeTotal: resolution.alternativeTotal,
          alternativeUnitRate: resolution.alternativeUnitRate,
          suggestedRateToSave: resolution.suggestedRateToSave,
          correctedFromId: prev.id,
          rawSegment: clause,
        });
        matchedAnyItemAction = true;
        hadCorrection = true;
        continue;
      }
    }

    if (!extracted.itemName) continue;
    // Require either a spoken number OR a remembered rate to treat as an item entry
    const hasMemory = Boolean(rateMemory[extracted.itemName.toLowerCase()]);
    if (extracted.spokenNumber === null && !hasMemory) continue;

    const resolution = resolveRateDisambiguation({
      itemName: extracted.itemName,
      displayName: extracted.displayName,
      quantity: extracted.quantity,
      unit: extracted.unit,
      spokenNumber: extracted.spokenNumber,
      hasExplicitRateWord: extracted.hasExplicitRateWord,
      rateMemory,
    });

    workingItems.push({
      id: makeRowId(idx),
      itemName: extracted.itemName,
      displayName: extracted.displayName,
      quantity: extracted.quantity,
      unit: extracted.unit,
      unitRate: resolution.unitRate,
      lineTotal: resolution.lineTotal,
      status: resolution.status,
      rateBadge: resolution.rateBadge,
      ambiguityKind: resolution.ambiguityKind,
      ambiguityPrompt: resolution.ambiguityPrompt,
      alternativeTotal: resolution.alternativeTotal,
      alternativeUnitRate: resolution.alternativeUnitRate,
      suggestedRateToSave: resolution.suggestedRateToSave,
      rawSegment: clause,
    });
    matchedAnyItemAction = true;
  }

  if (!matchedAnyItemAction) {
    return {
      rawTranscript,
      intent: "unresolved",
      items: workingItems,
      runningTotal: computeRunningTotal(workingItems),
      uncertainFieldIds: workingItems.filter((i) => i.status === "amber").map((i) => i.id),
      errorMessage: "Awaaz saaf nahi aayi, dobara boliye",
    };
  }

  return {
    rawTranscript,
    intent: hadCorrection && workingItems.length === (options.existingItems?.length ?? 0) ? "correction" : "new-item",
    items: workingItems,
    runningTotal: computeRunningTotal(workingItems),
    uncertainFieldIds: workingItems.filter((i) => i.status === "amber").map((i) => i.id),
  };
}
