import type { TransactionItemDTO } from "./customer";

export interface SaveTransactionInput {
  type: "SALE" | "REPAYMENT";
  items: TransactionItemDTO[];
  total: number;
  paidAmount: number;
  creditAmount: number;
  customerName?: string;
  rateUpdates?: Array<{
    itemName: string;
    lastRate: number;
    unit: string;
  }>;
}
