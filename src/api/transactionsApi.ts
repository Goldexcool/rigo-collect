import { apiRequest } from "@/api/client";
import { GetTransactionResponse, TransactionsListResponse } from "@/types/api";

interface TransactionsQuery {
  page?: number;
  limit?: number;
  accountId?: string;
  type?: "credit" | "debit";
  dateFrom?: string;
  dateTo?: string;
  reference?: string;
}

export function getTransactions(query: TransactionsQuery) {
  return apiRequest<TransactionsListResponse>("/transactions", {
    query: {
      page: query.page,
      limit: query.limit,
      accountId: query.accountId,
      type: query.type,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      reference: query.reference,
    },
  });
}

export function getTransactionByReference(reference: string) {
  return apiRequest<GetTransactionResponse>(`/transactions/${reference}`, {
  });
}
