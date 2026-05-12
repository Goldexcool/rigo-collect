"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getAccounts } from "@/api/accountsApi";
import { useSessionStore } from "@/components/AppProviders";
import { CopyButton } from "@/components/CopyButton";
import { ErrorPanel } from "@/components/ErrorPanel";
import { LoadingButton } from "@/components/LoadingButton";
import { ResponsePanel } from "@/components/ResponsePanel";
import { MetricCard, SectionHeading, SurfaceCard } from "@/components/SurfaceCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Account, AccountsListResponse, NestError } from "@/types/api";
import { formatCurrency, formatDateTime } from "@/utils/formatters";

function AccountRow({ account }: { account: Account }) {
  const [open, setOpen] = useState(false);
  const addresses = Array.isArray(account.accountAddress) ? account.accountAddress : [];

  return (
    <>
      <tr className="border-t border-slate-100">
        <td className="px-4 py-4 font-medium text-slate-900">{account.name}</td>
        <td className="px-4 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700">{account.id}</span>
            <CopyButton value={account.id} label="Copy ID" />
          </div>
        </td>
        <td className="px-4 py-4">{account.currency.code}</td>
        <td className="px-4 py-4">{formatCurrency(account.balance, account.currency.code)}</td>
        <td className="px-4 py-4"><StatusBadge value={account.status} /></td>
        <td className="px-4 py-4">{formatDateTime(account.createdAt)}</td>
        <td className="px-4 py-4">
          <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            Addresses
          </button>
        </td>
      </tr>
      {open ? (
        <tr className="bg-slate-50/80">
          <td colSpan={7} className="px-4 py-4">
            <div className="grid gap-3 md:grid-cols-2">
              {addresses.length ? addresses.map((address) => (
                <div key={address.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="font-semibold text-slate-950">{address.accountName}</p>
                    <div className="flex items-center gap-2">
                      {address.isDefaultAccountAddress ? <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Default</span> : null}
                      <StatusBadge value={address.status} />
                    </div>
                  </div>
                  <div className="space-y-2 text-sm text-slate-600">
                    <p>Account Number: <span className="font-medium text-slate-900">{address.accountNumber}</span></p>
                    <p>Bank: <span className="font-medium text-slate-900">{address.bankName}</span></p>
                    <p>Bank Code: <span className="font-medium text-slate-900">{address.bankCode}</span></p>
                  </div>
                </div>
              )) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
                  No account addresses were returned for this business account.
                </div>
              )}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function AccountsPage() {
  const { authConfigured, responses, setResponse } = useSessionStore();
  const [currency, setCurrency] = useState("NGN");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<NestError | null>(null);
  const [hasAttemptedAutoload, setHasAttemptedAutoload] = useState(false);
  const response = responses.accounts as AccountsListResponse | undefined;
  const accounts = (response?.data ?? []).filter((account): account is Account => Boolean(account) && typeof account.id === "string");
  const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);
  const activeAccounts = accounts.filter((account) => String(account.status ?? "").toLowerCase().includes("active")).length;

  const onFetchAccounts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getAccounts(currency);
      setResponse("accounts", result);
    } catch (nextError) {
      setError(nextError as NestError);
    } finally {
      setIsLoading(false);
    }
  }, [currency, setResponse]);

  useEffect(() => {
    if (!authConfigured || response || isLoading || hasAttemptedAutoload) {
      return;
    }

    setHasAttemptedAutoload(true);
    void onFetchAccounts();
  }, [authConfigured, hasAttemptedAutoload, isLoading, onFetchAccounts, response]);

  return (
    <div className="space-y-4">
      <SurfaceCard>
        <SectionHeading title="Business Accounts" description="Pull active business accounts and reuse their IDs in downstream flows." />
        <div className="mb-4 flex flex-col gap-3 md:flex-row">
          <input value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} className="input-base w-full md:max-w-xs" placeholder="Currency" />
          <LoadingButton
            isLoading={isLoading}
            onClick={async () => {
              setHasAttemptedAutoload(true);
              await onFetchAccounts();
            }}
          >
            Refresh Accounts
          </LoadingButton>
        </div>
        <ErrorPanel error={error} />
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Accounts" value={accounts.length} />
          <MetricCard label="Total Balance" value={formatCurrency(totalBalance, currency || "NGN")} />
          <MetricCard label="Currency" value={currency || "NGN"} />
          <MetricCard label="Active Accounts" value={activeAccounts} />
        </div>
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeading title="Accounts Table" description="Account IDs are reusable in the sub-account and payout flows." />
        {accounts.length ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Account Name</th>
                  <th className="px-4 py-3 font-semibold">Account ID</th>
                  <th className="px-4 py-3 font-semibold">Currency</th>
                  <th className="px-4 py-3 font-semibold">Balance</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => (
                  <AccountRow key={account.id} account={account} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
            Fetch accounts to review balances, statuses, and account address details.
          </div>
        )}
      </SurfaceCard>

      <ResponsePanel data={response} />
    </div>
  );
}
