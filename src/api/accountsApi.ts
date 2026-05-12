import { apiRequest } from "@/api/client";
import {
  AccountsListResponse,
  CreateSubaccountRequest,
  CreateSubaccountResponse,
  GetSubaccountResponse,
  SubaccountsListResponse,
} from "@/types/api";

export function getAccounts(currency?: string) {
  return apiRequest<AccountsListResponse>("/accounts", {
    query: { currency },
  });
}

export function listSubaccounts(page = 1, limit = 20) {
  return apiRequest<SubaccountsListResponse>("/accounts/subaccounts", {
    query: { page, limit },
  });
}

export function createSubaccount(body: CreateSubaccountRequest) {
  return apiRequest<CreateSubaccountResponse>("/accounts/subaccounts", {
    method: "POST",
    body,
  });
}

export function getSubaccount(accountNumber: string) {
  return apiRequest<GetSubaccountResponse>("/accounts/subaccounts/single", {
    query: { accountNumber },
  });
}
