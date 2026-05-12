import { apiRequest } from "@/api/client";
import { HealthResponse } from "@/types/api";

export function getHealth() {
  return apiRequest<HealthResponse>("/health", { unauthenticated: true });
}
