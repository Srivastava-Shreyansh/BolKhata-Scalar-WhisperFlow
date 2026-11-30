import type {
  ParsedLineItem,
  ParsedResult,
  RememberedRate,
} from "@/types/parser";
import { resolveNumberSequences } from "./numberWords";
import { normalizeUnit } from "./unitWords";
import { isKnownKiranaAlias, lookupKiranaItem } from "./itemDictionary";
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

/**
 * Order-agnostic segment extractor: handles "2 kilo chini 90", "chini 2 kilo 90",
 * and "90 ka 2 kilo chini".
 */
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
  const consumedIndices = new Set<number>();

  // Pass 1: Bind explicit (number + unit) pairs anywhere in the clause as quantity + unit
  for (let i = 0; i < seq.length - 1; i++) {
    const tok = seq[i];
    const nextTok = seq[i + 1];
    if (typeof tok === "number" && typeof nextTok === "string") {
      const normalized = normalizeUnit(nextTok);
      if (normalized && quantity === null) {
        quantity = tok;
        unit = normalized;
        consumedIndices.add(i);
        consumedIndices.add(i + 1);
      }
    }
  }

  // Pass 2: Extract remaining numbers (price / qty fallback), rate cues, and item words
  const looseNumbers: Array<{ val: number; idx: number; hasRateCue: boolean }> = [];

  for (let i = 0; i < seq.length; i++) {
    if (consumedIndices.has(i)) continue;
    const tok = seq[i];

    if (typeof tok === "number") {
      const prev = i > 0 ? seq[i - 1] : null;
      const next = i + 1 < seq.length ? seq[i + 1] : null;
      const nextLower = typeof next === "string" ? next.toLowerCase() : "";
      const prevLower = typeof prev === "string" ? prev.toLowerCase() : "";
      const cued =
        RATE_CUE_WORDS.has(nextLower) ||
        RATE_CUE_WORDS.has(prevLower) ||
        (normalizeUnit(nextLower) !== null && itemWords.length > 0);
      if (cued) hasExplicitRateWord = true;
      looseNumbers.push({ val: tok, idx: i, hasRateCue: cued });
      continue;
    }

    const lower = tok.toLowerCase();
    const normalizedUnit = normalizeUnit(lower);
    if (normalizedUnit) {
      if (unit === null) unit = normalizedUnit;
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

  if (looseNumbers.length === 1) {
    // Single loose number alongside itemWords is price (unless qty wasn't set and price is cued)
    spokenNumber = looseNumbers[0].val;
  } else if (looseNumbers.length >= 2) {
    const cued = looseNumbers.find((n) => n.hasRateCue);
    if (cued) {
      spokenNumber = cued.val;
      const other = looseNumbers.find((n) => n !== cued);
      if (quantity === null && other) quantity = other.val;
    } else {
      if (quantity === null) quantity = looseNumbers[0].val;
      spokenNumber = looseNumbers[looseNumbers.length - 1].val;
    }
  }

  if (itemWords.length === 0 && spokenNumber === null && quantity === null) {
    return null;
  }

  if (itemWords.length === 0) {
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

/**
 * Splits comma-less run-on utterances (e.g. "2 kilo chini 90 1 tel 145 namak 20")
 * into individual item clauses by detecting completed (item + price) tuples.
 */
function splitRunOnClause(clause: string): string[] {
  const rawTokens = clause.trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length <= 3) return [clause];

  const seq = resolveNumberSequences(rawTokens);
  const subClauses: string[] = [];
  let current: string[] = [];
  let seenItemWord = false;
  let seenPriceAfterItem = false;

  for (let i = 0; i < rawTokens.length; i++) {
    const tok = seq[i];
    const raw = rawTokens[i];
    const lower = typeof tok === "string" ? tok.toLowerCase() : "";

    const isUnit = typeof tok === "string" && normalizeUnit(lower) !== null;
    const isRateCue = typeof tok === "string" && RATE_CUE_WORDS.has(lower);
    const isFiller = typeof tok === "string" && FILLER_WORDS.has(lower);
    const isCorrectionStart = CORRECTION_PREFIX_RE.test(raw);

    if (
      seenItemWord &&
      seenPriceAfterItem &&
      (typeof tok === "number" || isCorrectionStart || isKnownKiranaAlias(lower))
    ) {
      subClauses.push(current.join(" "));
      current = [raw];
      seenItemWord = typeof tok === "string" && !isUnit && !isRateCue && !isFiller && !isCorrectionStart;
      seenPriceAfterItem = false;
      continue;
    }

    current.push(raw);

    if (typeof tok === "string" && !isUnit && !isRateCue && !isFiller && !isCorrectionStart) {
      seenItemWord = true;
    } else if (typeof tok === "number" && seenItemWord) {
      const nextTok = i + 1 < seq.length ? seq[i + 1] : null;
      const nextIsUnit = typeof nextTok === "string" && normalizeUnit(nextTok.toLowerCase()) !== null;
      if (!nextIsUnit) {
        seenPriceAfterItem = true;
      }
    }
  }

  if (current.length > 0) {
    subClauses.push(current.join(" "));
  }

  return subClauses;
}

function splitIntoClauses(transcript: string): string[] {
  const rough = transcript
    .split(/[,;\n]+|\s+\baur\b\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const clause of rough) {
    if (classifyNonItemIntent(clause)) {
      result.push(clause);
    } else {
      result.push(...splitRunOnClause(clause));
    }
  }
  return result;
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

  const rawClauses = rawTranscript
    .split(/[,;\n]+|\s+\baur\b\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  // Check if utterance is purely a non-item command (single clause)
  if (rawClauses.length <= 1) {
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
  }

  // Support single-breath "items..., settlement" (e.g. "2 kilo chini 90, Ramesh ke udhaar mein")
  let trailingSettlement = null;
  const itemClausesSource: string[] = [];

  for (let i = 0; i < rawClauses.length; i++) {
    const clause = rawClauses[i];
    const classified = classifyNonItemIntent(clause);
    if (classified && i >= rawClauses.length - 2) {
      // Combine remaining clauses for split like "100 cash diya, baaki Sharma ji ke udhaar mein"
      const combinedTail = rawClauses.slice(i).join(", ");
      trailingSettlement = classifyNonItemIntent(combinedTail) ?? classified;
      break;
    }
    itemClausesSource.push(clause);
  }

  const clauses = itemClausesSource.flatMap((c) => splitRunOnClause(c));
  let matchedAnyItemAction = false;
  let hadCorrection = false;

  for (let idx = 0; idx < clauses.length; idx++) {
    const clause = clauses[idx];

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

  if (trailingSettlement) {
    return {
      rawTranscript,
      intent: trailingSettlement.intent,
      items: workingItems,
      runningTotal: computeRunningTotal(workingItems),
      uncertainFieldIds: workingItems.filter((i) => i.status === "amber").map((i) => i.id),
      payment: trailingSettlement.payment,
      repayment: trailingSettlement.repayment,
      hisabQuery: trailingSettlement.hisabQuery,
    };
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
