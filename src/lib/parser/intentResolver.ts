import type {
  HisabQuery,
  ParserIntent,
  PaymentIntentDetails,
  RepaymentIntentDetails,
} from "@/types/parser";
import { parseNumberToken } from "./numberWords";

export interface IntentClassification {
  intent: ParserIntent;
  payment?: PaymentIntentDetails;
  repayment?: RepaymentIntentDetails;
  hisabQuery?: HisabQuery;
}

const STOP_CUSTOMER_WORDS = new Set([
  "ke",
  "ka",
  "ki",
  "ko",
  "ne",
  "mein",
  "me",
  "meinn",
  "udhaar",
  "udhar",
  "khata",
  "khate",
  "daal",
  "dal",
  "do",
  "likh",
  "jama",
  "kiye",
  "kiya",
  "diya",
  "diye",
  "baaki",
  "baki",
  "cash",
  "upi",
  "rupaye",
  "rupees",
  "rs",
]);

function extractCustomerName(segment: string): string | undefined {
  // Match "<Name> ke udhaar" or "<Name> ne <amt> jama" or "baaki <Name> ke"
  const udhaarMatch = segment.match(
    /(?:baaki\s+)?([a-zA-Z\s]{2,35}?)\s+(?:ke|ka|ki)\s+(?:udhaar|udhar|khata|khate)/i
  );
  if (udhaarMatch && udhaarMatch[1]) {
    const candidate = cleanCustomerCandidate(udhaarMatch[1]);
    if (candidate) return candidate;
  }

  const repayMatch = segment.match(
    /([a-zA-Z\s]{2,35}?)\s+ne\s+[\d\w\s₹.]*?(?:jama|diya|diye|bhara|waapas|wapas)/i
  );
  if (repayMatch && repayMatch[1]) {
    const candidate = cleanCustomerCandidate(repayMatch[1]);
    if (candidate) return candidate;
  }

  return undefined;
}

function cleanCustomerCandidate(raw: string): string | undefined {
  const words = raw
    .trim()
    .split(/\s+/)
    .filter((w) => !STOP_CUSTOMER_WORDS.has(w.toLowerCase()) && parseNumberToken(w) === null);

  if (words.length === 0) return undefined;

  return words
    .map((w) => (w.toLowerCase() === "ji" ? "ji" : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

function extractFirstNumber(segment: string): number | undefined {
  const tokens = segment.split(/[\s,]+/).filter(Boolean);
  for (const token of tokens) {
    const num = parseNumberToken(token);
    if (num !== null) return num;
  }
  return undefined;
}

export function classifyNonItemIntent(transcript: string): IntentClassification | null {
  const lower = transcript.trim().toLowerCase();
  if (!lower) return null;

  // 1. Hisab / Analytics queries
  if (
    /\b(hisab|hisaab|report|summary|kamai|sale|sales)\b/.test(lower) ||
    (/\b(aaj|mahine|mahina|month|kal|today|yesterday)\b/.test(lower) &&
      /\b(udhaar|udhar|kitna|batao|dikhao|total|hisab)\b/.test(lower))
  ) {
    const period: HisabQuery["period"] = /\b(kal|yesterday)\b/.test(lower)
      ? "yesterday"
      : /\b(mahine|mahina|month)\b/.test(lower)
        ? "month"
        : /\b(aaj|today)\b/.test(lower)
          ? "today"
          : "all";

    const metric: HisabQuery["metric"] = /\b(udhaar|udhar|pending|baki|baaki)\b/.test(lower)
      ? "udhaar"
      : /\b(sale|sales|kamai|bikri)\b/.test(lower)
        ? "sales"
        : "summary";

    return {
      intent: "hisab-query",
      hisabQuery: { period, metric, rawQuery: transcript.trim() },
    };
  }

  // 2. Customer Repayment: "<Customer> ne 200 jama kiye"
  if (/\b(jama|wapas|waapas|chukaya|chukaye|repay)\b/.test(lower)) {
    const customerName = extractCustomerName(transcript);
    const amount = extractFirstNumber(transcript);
    return {
      intent: "repayment",
      repayment: {
        customerName,
        amount,
        needsCustomerPrompt: !customerName,
      },
    };
  }

  // 3. Partial Split: "100 cash diya, baaki Sharma ji ke udhaar mein"
  const hasCashOrUpi = /\b(cash|upi|online|gpay|paytm|phonepe)\b/.test(lower);
  const hasUdhaar = /\b(udhaar|udhar|khata|khate)\b/.test(lower);
  const hasSplitCue = /\b(baaki|baki|rest)\b/.test(lower);

  if ((hasCashOrUpi && hasUdhaar) || (hasUdhaar && hasSplitCue)) {
    const paidAmount = extractFirstNumber(transcript);
    const customerName = extractCustomerName(transcript);
    const mode = /\b(upi|online|gpay|paytm|phonepe)\b/.test(lower) ? "UPI" : "CASH";
    return {
      intent: "split",
      payment: {
        mode,
        paidAmount,
        customerName,
        needsCustomerPrompt: !customerName,
      },
    };
  }

  // 4. Full Udhaar: "Ramesh ke udhaar mein daal do"
  if (hasUdhaar) {
    const customerName = extractCustomerName(transcript);
    return {
      intent: "udhaar",
      payment: {
        customerName,
        needsCustomerPrompt: !customerName,
      },
    };
  }

  // 5. Full Cash / UPI payment: "cash mila", "UPI ho gaya"
  if (
    hasCashOrUpi &&
    /\b(mila|mile|ho\s*gaya|hua|paid|de\s*diya|diya|kar\s*diya|clear)\b/.test(lower)
  ) {
    const mode = /\b(upi|online|gpay|paytm|phonepe)\b/.test(lower) ? "UPI" : "CASH";
    return {
      intent: "payment",
      payment: { mode },
    };
  }

  return null;
}
