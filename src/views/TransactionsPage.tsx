"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { z } from "zod";
import { getTransactionByReference, getTransactions } from "@/api/transactionsApi";
import { useSessionStore } from "@/components/AppProviders";
import { CopyButton } from "@/components/CopyButton";
import { ErrorPanel } from "@/components/ErrorPanel";
import { LoadingButton } from "@/components/LoadingButton";
import { ResponsePanel } from "@/components/ResponsePanel";
import { MetricCard, SectionHeading, SurfaceCard } from "@/components/SurfaceCard";
import { StatusBadge } from "@/components/StatusBadge";
import { GetTransactionResponse, NestError, Transaction, TransactionsListResponse } from "@/types/api";
import { formatCurrency, formatDateTime, toIsoString } from "@/utils/formatters";

const lookupSchema = z.object({
  reference: z.string().min(1, "Reference is required"),
});

function TransactionRow({ transaction }: { transaction: Transaction }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <tr className="border-t border-slate-100 odd:bg-white even:bg-slate-50/40 hover:bg-slate-50">
        <td className="px-4 py-4">
          <div className="space-y-2">
            <p className="font-medium text-slate-950">{transaction.reference}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton value={transaction.reference} label="Copy ref" />
              <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {open ? "Hide details" : "View details"}
              </button>
            </div>
          </div>
        </td>
        <td className="px-4 py-4">{formatCurrency(transaction.amount, transaction.currency)}</td>
        <td className="px-4 py-4">{formatCurrency(transaction.settlementAmount, transaction.currency)}</td>
        <td className="px-4 py-4">{formatCurrency(transaction.fee, transaction.currency)}</td>
        <td className="px-4 py-4">{transaction.currency}</td>
        <td className="px-4 py-4"><StatusBadge value={transaction.type} /></td>
        <td className="px-4 py-4"><StatusBadge value={transaction.status} /></td>
        <td className="px-4 py-4">{transaction.account.name}</td>
        <td className="px-4 py-4">{formatDateTime(transaction.createdAt)}</td>
      </tr>
      {open ? (
        <tr className="bg-slate-50">
          <td colSpan={9} className="px-4 py-4">
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Transaction summary</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="space-y-1 text-sm text-slate-600">
                    <p className="font-medium text-slate-950">Transaction ID</p>
                    <p>{transaction.id}</p>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600">
                    <p className="font-medium text-slate-950">Provider ID</p>
                    <p>{transaction.transactionId || "Not provided"}</p>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600">
                    <p className="font-medium text-slate-950">Created</p>
                    <p>{formatDateTime(transaction.createdAt)}</p>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600">
                    <p className="font-medium text-slate-950">Updated</p>
                    <p>{formatDateTime(transaction.updatedAt)}</p>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600">
                    <p className="font-medium text-slate-950">Account</p>
                    <p>{transaction.account.name}</p>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600">
                    <p className="font-medium text-slate-950">Currency</p>
                    <p>{transaction.currency}</p>
                  </div>
                </div>
              </div>
              <ResponsePanel title="Transaction JSON" data={transaction} />
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function TransactionsPage() {
  const { authConfigured, responses, setResponse } = useSessionStore();
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    accountId: "",
    type: "all",
    dateFrom: "",
    dateTo: "",
    reference: "",
  });
  const [listLoading, setListLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [listError, setListError] = useState<NestError | null>(null);
  const [lookupError, setLookupError] = useState<NestError | null>(null);
  const [hasAttemptedListAutoload, setHasAttemptedListAutoload] = useState(false);
  const listResponse = responses.transactionsList as TransactionsListResponse | undefined;
  const lookupResponse = responses.transactionLookup as GetTransactionResponse | undefined;

  const lookupForm = useForm<z.infer<typeof lookupSchema>>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      reference: "",
    },
  });

  const onFetchTransactions = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const result = await getTransactions({
        page: filters.page,
        limit: filters.limit,
        accountId: filters.accountId || undefined,
        type: filters.type === "all" ? undefined : (filters.type as "credit" | "debit"),
        dateFrom: toIsoString(filters.dateFrom),
        dateTo: toIsoString(filters.dateTo),
        reference: filters.reference || undefined,
      });
      setResponse("transactionsList", result);
    } catch (nextError) {
      setListError(nextError as NestError);
    } finally {
      setListLoading(false);
    }
  }, [filters.accountId, filters.dateFrom, filters.dateTo, filters.limit, filters.page, filters.reference, filters.type, setResponse]);

  useEffect(() => {
    if (!authConfigured || listResponse || listLoading || hasAttemptedListAutoload) {
      return;
    }

    setHasAttemptedListAutoload(true);
    void onFetchTransactions();
  }, [authConfigured, hasAttemptedListAutoload, listLoading, listResponse, onFetchTransactions]);

  async function onLookup(values: z.infer<typeof lookupSchema>) {
    setLookupLoading(true);
    setLookupError(null);
    try {
      const result = await getTransactionByReference(values.reference);
      setResponse("transactionLookup", result);
    } catch (nextError) {
      setLookupError(nextError as NestError);
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <SurfaceCard>
        <SectionHeading title="Transaction Filters" description="Filter by account, type, date range, or reference." />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <input type="number" min={1} value={filters.page} onChange={(event) => setFilters((current) => ({ ...current, page: Number(event.target.value) }))} className="input-base" placeholder="Page" />
          <input type="number" min={1} value={filters.limit} onChange={(event) => setFilters((current) => ({ ...current, limit: Number(event.target.value) }))} className="input-base" placeholder="Limit" />
          <input value={filters.accountId} onChange={(event) => setFilters((current) => ({ ...current, accountId: event.target.value }))} className="input-base" placeholder="Account ID" />
          <select value={filters.type} onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value }))} className="input-base">
            <option value="all">All types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>
          <input type="datetime-local" value={filters.dateFrom} onChange={(event) => setFilters((current) => ({ ...current, dateFrom: event.target.value }))} className="input-base" />
          <input type="datetime-local" value={filters.dateTo} onChange={(event) => setFilters((current) => ({ ...current, dateTo: event.target.value }))} className="input-base" />
          <input value={filters.reference} onChange={(event) => setFilters((current) => ({ ...current, reference: event.target.value }))} className="input-base" placeholder="Reference" />
          <div className="flex gap-3">
            <LoadingButton
              isLoading={listLoading}
              onClick={async () => {
                setHasAttemptedListAutoload(true);
                await onFetchTransactions();
              }}
            >
              Refresh Transactions
            </LoadingButton>
            <LoadingButton type="button" variant="outline" onClick={() => setFilters({ page: 1, limit: 10, accountId: "", type: "all", dateFrom: "", dateTo: "", reference: "" })}>Clear</LoadingButton>
          </div>
        </div>
        <div className="mt-4">
          <ErrorPanel error={listError} />
        </div>
        {listResponse?.data ? (
          <>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <MetricCard label="Total Items" value={listResponse.data.meta.totalItems} />
              <MetricCard label="Current Page" value={listResponse.data.meta.page} />
              <MetricCard label="Total Pages" value={listResponse.data.meta.totalPages} />
            </div>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Reference</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Settlement</th>
                    <th className="px-4 py-3 font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Currency</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Account</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {listResponse.data.transactions.map((transaction) => (
                    <TransactionRow key={transaction.id} transaction={transaction} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">No transactions loaded yet.</div>
        )}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeading title="Transaction Lookup" description="Search a single transaction record quickly by reference." />
        <form onSubmit={lookupForm.handleSubmit(onLookup)} className="flex flex-col gap-3 md:flex-row">
          <div className="w-full md:max-w-md">
            <input {...lookupForm.register("reference")} className="input-base" placeholder="Reference" />
            <p className="mt-2 text-xs text-rose-600">{lookupForm.formState.errors.reference?.message}</p>
          </div>
          <LoadingButton type="submit" isLoading={lookupLoading}>Search</LoadingButton>
        </form>
        <div className="mt-4">
          <ErrorPanel error={lookupError} />
        </div>
        {lookupResponse?.data.transaction ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2">
                <p>Transaction ID: <span className="font-medium text-slate-950">{lookupResponse.data.transaction.id}</span></p>
                <div className="flex flex-wrap items-center gap-2">
                  <p>Reference: <span className="font-medium text-slate-950">{lookupResponse.data.transaction.reference}</span></p>
                  <CopyButton value={lookupResponse.data.transaction.reference} label="Copy reference" />
                </div>
              </div>
              <StatusBadge value={lookupResponse.data.transaction.status} />
            </div>
          </div>
        ) : null}
      </SurfaceCard>

      <ResponsePanel title="Transactions JSON" data={{ listResponse, lookupResponse }} />
    </div>
  );
}
