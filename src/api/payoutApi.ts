import { apiRequest } from "@/api/client";
import {
  ResolveAccountApiResponse,
  Bank,
  InitiatePayoutRequest,
  InitiatePayoutResponse,
  PayoutFeeRequest,
  PayoutFeeResponse,
  ResolveAccountRequest,
  ResolveAccountResponse,
} from "@/types/api";

export function getBanks(country = "NGN") {
  return apiRequest<Bank[]>("/payout/banks", {
    query: { country },
  });
}

export function resolvePayoutAccount(body: ResolveAccountRequest) {
  return apiRequest<ResolveAccountResponse | ResolveAccountApiResponse>("/payout/resolve-account", {
    method: "POST",
    body,
  }).then((result) => {
    if (
      result &&
      typeof result === "object" &&
      "status" in result &&
      "data" in result &&
      result.data &&
      typeof result.data === "object"
    ) {
      return result.data as ResolveAccountResponse;
    }

    return result as ResolveAccountResponse;
  });
}

export function calculatePayoutFee(body: PayoutFeeRequest) {
  return apiRequest<PayoutFeeResponse>("/payout/fee", {
    method: "POST",
    body,
  });
}

export function initiatePayout(body: InitiatePayoutRequest) {
  return apiRequest<InitiatePayoutResponse>("/payout/initiate", {
    method: "POST",
    body,
  });
}
