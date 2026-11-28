export interface CustomerSummary {
  id: string;
  name: string;
  balance: number;
  createdAt: string;
}

export interface TransactionItemDTO {
  itemName: string;
  displayName: string;
  quantity: number;
  unit: string;
  unitRate: number;
  lineTotal: number;
}

export interface TransactionDTO {
  id: string;
  customerId: string | null;
  customerName: string | null;
  items: TransactionItemDTO[];
  total: number;
  paidAmount: number;
  creditAmount: number;
  type: "SALE" | "REPAYMENT";
  createdAt: string;
}

export interface CustomerDetailDTO extends CustomerSummary {
  transactions: TransactionDTO[];
}
