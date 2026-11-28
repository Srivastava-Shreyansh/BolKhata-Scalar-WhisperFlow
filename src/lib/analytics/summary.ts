import { parseTranscript } from "@/lib/parser/parseEngine";

export interface AnalyticsTransactionRecord {
  total: number;
  paidAmount: number;
  creditAmount: number;
  type: "SALE" | "REPAYMENT";
  createdAt: Date;
}

export interface AnalyticsSummaryCards {
  todaysSales: number;
  paidCashUpi: number;
  newUdhaar: number;
  udhaarRecovered: number;
  totalPendingUdhaar: number;
}

export interface TrendPoint {
  label: string;
  dateKey: string;
  sales: number;
  paid: number;
  udhaar: number;
}

export interface HisabAnswer {
  query: string;
  answerText: string;
  highlightCards: Array<keyof AnalyticsSummaryCards>;
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function computeAnalytics(
  transactions: AnalyticsTransactionRecord[],
  customerBalances: number[],
  now: Date = new Date()
): {
  cards: AnalyticsSummaryCards;
  dailySeries: TrendPoint[];
  monthlySeries: TrendPoint[];
} {
  const todayKey = toDayKey(now);
  let todaysSales = 0;
  let paidCashUpi = 0;
  let newUdhaar = 0;
  let udhaarRecovered = 0;

  // Build 14-day buckets
  const dailyMap = new Map<string, TrendPoint>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = toDayKey(d);
    const label = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" });
    dailyMap.set(key, { label, dateKey: key, sales: 0, paid: 0, udhaar: 0 });
  }

  const monthlyMap = new Map<string, TrendPoint>();

  for (const t of transactions) {
    const dayKey = toDayKey(t.createdAt);
    const monthKey = dayKey.slice(0, 7);

    if (dayKey === todayKey) {
      if (t.type === "SALE") {
        todaysSales += t.total;
        paidCashUpi += t.paidAmount;
        newUdhaar += t.creditAmount;
      } else {
        udhaarRecovered += t.paidAmount;
      }
    }

    const dailyBucket = dailyMap.get(dayKey);
    if (dailyBucket && t.type === "SALE") {
      dailyBucket.sales = roundMoney(dailyBucket.sales + t.total);
      dailyBucket.paid = roundMoney(dailyBucket.paid + t.paidAmount);
      dailyBucket.udhaar = roundMoney(dailyBucket.udhaar + t.creditAmount);
    }

    if (!monthlyMap.has(monthKey)) {
      const mLabel = t.createdAt.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      });
      monthlyMap.set(monthKey, { label: mLabel, dateKey: monthKey, sales: 0, paid: 0, udhaar: 0 });
    }
    const mBucket = monthlyMap.get(monthKey)!;
    if (t.type === "SALE") {
      mBucket.sales = roundMoney(mBucket.sales + t.total);
      mBucket.paid = roundMoney(mBucket.paid + t.paidAmount);
      mBucket.udhaar = roundMoney(mBucket.udhaar + t.creditAmount);
    }
  }

  const totalPendingUdhaar = roundMoney(
    customerBalances.reduce((sum, b) => sum + b, 0)
  );

  return {
    cards: {
      todaysSales: roundMoney(todaysSales),
      paidCashUpi: roundMoney(paidCashUpi),
      newUdhaar: roundMoney(newUdhaar),
      udhaarRecovered: roundMoney(udhaarRecovered),
      totalPendingUdhaar,
    },
    dailySeries: Array.from(dailyMap.values()),
    monthlySeries: Array.from(monthlyMap.values()).sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey)
    ),
  };
}

export function resolveHisabQuery(
  query: string,
  transactions: AnalyticsTransactionRecord[],
  cards: AnalyticsSummaryCards,
  now: Date = new Date()
): HisabAnswer {
  const parsed = parseTranscript(query);
  const period = parsed.hisabQuery?.period ?? "today";
  const metric = parsed.hisabQuery?.metric ?? "summary";

  if (period === "yesterday") {
    const y = new Date(now);
    y.setUTCDate(y.getUTCDate() - 1);
    const yKey = toDayKey(y);
    const ySales = transactions
      .filter((t) => t.type === "SALE" && toDayKey(t.createdAt) === yKey)
      .reduce((s, t) => s + t.total, 0);
    const yUdhaar = transactions
      .filter((t) => t.type === "SALE" && toDayKey(t.createdAt) === yKey)
      .reduce((s, t) => s + t.creditAmount, 0);

    return {
      query,
      answerText: `Kal ki total bikri ₹${roundMoney(ySales)} thi, jisme ₹${roundMoney(yUdhaar)} udhaar raha.`,
      highlightCards: ["todaysSales", "newUdhaar"],
    };
  }

  if (period === "month") {
    const mKey = toDayKey(now).slice(0, 7);
    const monthSales = transactions
      .filter((t) => t.type === "SALE" && toDayKey(t.createdAt).startsWith(mKey))
      .reduce((s, t) => s + t.total, 0);
    const monthUdhaar = transactions
      .filter((t) => t.type === "SALE" && toDayKey(t.createdAt).startsWith(mKey))
      .reduce((s, t) => s + t.creditAmount, 0);
    const monthRecovered = transactions
      .filter((t) => t.type === "REPAYMENT" && toDayKey(t.createdAt).startsWith(mKey))
      .reduce((s, t) => s + t.paidAmount, 0);

    if (metric === "udhaar") {
      return {
        query,
        answerText: `Is mahine naya udhaar ₹${roundMoney(monthUdhaar)} hua, ₹${roundMoney(monthRecovered)} jama hua, aur total pending udhaar ₹${cards.totalPendingUdhaar} hai.`,
        highlightCards: ["newUdhaar", "udhaarRecovered", "totalPendingUdhaar"],
      };
    }

    return {
      query,
      answerText: `Is mahine ki total bikri ₹${roundMoney(monthSales)} hai, naya udhaar ₹${roundMoney(monthUdhaar)}, aur total pending udhaar ₹${cards.totalPendingUdhaar} hai.`,
      highlightCards: ["todaysSales", "newUdhaar", "totalPendingUdhaar"],
    };
  }

  if (metric === "udhaar") {
    return {
      query,
      answerText: `Aaj naya udhaar ₹${cards.newUdhaar} hai, ₹${cards.udhaarRecovered} recover hua, aur total pending udhaar ₹${cards.totalPendingUdhaar} hai.`,
      highlightCards: ["newUdhaar", "udhaarRecovered", "totalPendingUdhaar"],
    };
  }

  return {
    query,
    answerText: `Aaj ki total bikri ₹${cards.todaysSales} hai: ₹${cards.paidCashUpi} cash/UPI mila, ₹${cards.newUdhaar} naya udhaar, aur ₹${cards.udhaarRecovered} purana udhaar jama hua.`,
    highlightCards: ["todaysSales", "paidCashUpi", "newUdhaar", "udhaarRecovered"],
  };
}
