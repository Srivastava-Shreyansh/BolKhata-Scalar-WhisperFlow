export type RateBadge = "none" | "rate-saved" | "rate-remembered" | "rate-conflict" | "rate-uncertain";

export type RowStatus = "confirmed" | "amber" | "corrected" | "removed";

export type AmbiguityKind = "total-vs-rate" | "rate-conflict" | "missing-price";

export interface ParsedLineItem {
  id: string;
  itemName: string;
  displayName: string;
  quantity: number;
  unit: string;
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
  correctedFromId?: string;
  rawSegment: string;
}

export interface RememberedRate {
  itemName: string;
  lastRate: number;
  unit: string;
}

export type ParserIntent =
  | "new-item"
  | "correction"
  | "payment"
  | "udhaar"
  | "split"
  | "repayment"
  | "hisab-query"
  | "unresolved";

export type PaymentMode = "CASH" | "UPI";

export interface HisabQuery {
  period: "today" | "yesterday" | "month" | "all";
  metric: "summary" | "udhaar" | "sales";
  rawQuery: string;
}

export interface PaymentIntentDetails {
  mode?: PaymentMode;
  paidAmount?: number;
  creditAmount?: number;
  customerName?: string;
  needsCustomerPrompt?: boolean;
}

export interface RepaymentIntentDetails {
  customerName?: string;
  amount?: number;
  needsCustomerPrompt?: boolean;
}

export interface ParsedResult {
  rawTranscript: string;
  intent: ParserIntent;
  items: ParsedLineItem[];
  runningTotal: number;
  uncertainFieldIds: string[];
  payment?: PaymentIntentDetails;
  repayment?: RepaymentIntentDetails;
  hisabQuery?: HisabQuery;
  errorMessage?: string;
}
