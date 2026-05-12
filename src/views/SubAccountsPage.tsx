"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { createSubaccount, getSubaccount, listSubaccounts } from "@/api/accountsApi";
import { useSessionStore } from "@/components/AppProviders";
import { CopyButton } from "@/components/CopyButton";
import { ErrorPanel } from "@/components/ErrorPanel";
import { LoadingButton } from "@/components/LoadingButton";
import { ResponsePanel } from "@/components/ResponsePanel";
import { MetricCard, SectionHeading, SurfaceCard } from "@/components/SurfaceCard";
import { StatusBadge } from "@/components/StatusBadge";
import {
  CreateSubaccountResponse,
  GetSubaccountResponse,
  NestError,
  SubaccountsListResponse,
} from "@/types/api";

const createSchema = z.object({
  accountId: z.string().min(1, "Account ID is required"),
  accountName: z.string().min(1, "Account name is required"),
  currency: z.string().min(1, "Currency is required"),
});

const lookupSchema = z.object({
  accountNumber: z.string().min(1, "Account number is required"),
});

export function SubAccountsPage() {
  const { authConfigured, responses, setResponse } = useSessionStore();
  const [listPage, setListPage] = useState(1);
  const [listLimit, setListLimit] = useState(20);
  const [listLoading, setListLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [listError, setListError] = useState<NestError | null>(null);
  const [createError, setCreateError] = useState<NestError | null>(null);
  const [lookupError, setLookupError] = useState<NestError | null>(null);
  const [hasAttemptedListAutoload, setHasAttemptedListAutoload] = useState(false);
  const listResponse = responses.subaccountsList as SubaccountsListResponse | undefined;
  const createResponse = responses.subaccountsCreate as CreateSubaccountResponse | undefined;
  const lookupResponse = responses.subaccountsLookup as GetSubaccountResponse | undefined;

  const createForm = useForm<z.infer<typeof createSchema>>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      accountId: "",
      accountName: "",
      currency: "NGN",
    },
  });

  const lookupForm = useForm<z.infer<typeof lookupSchema>>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      accountNumber: "",
    },
  });

  const onFetchList = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const result = await listSubaccounts(listPage, listLimit);
      setResponse("subaccountsList", result);
    } catch (nextError) {
      setListError(nextError as NestError);
    } finally {
      setListLoading(false);
    }
  }, [listLimit, listPage, setResponse]);

  useEffect(() => {
    if (!authConfigured || listResponse || listLoading || hasAttemptedListAutoload) {
      return;
    }

    setHasAttemptedListAutoload(true);
    void onFetchList();
  }, [authConfigured, hasAttemptedListAutoload, listLoading, listResponse, onFetchList]);

  async function onCreate(values: z.infer<typeof createSchema>) {
    setCreateLoading(true);
    setCreateError(null);
    try {
      const result = await createSubaccount(values);
      setResponse("subaccountsCreate", result);
    } catch (nextError) {
      setCreateError(nextError as NestError);
    } finally {
      setCreateLoading(false);
    }
  }

  async function onLookup(values: z.infer<typeof lookupSchema>) {
    setLookupLoading(true);
    setLookupError(null);
    try {
      const result = await getSubaccount(values.accountNumber);
      setResponse("subaccountsLookup", result);
    } catch (nextError) {
      setLookupError(nextError as NestError);
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <SurfaceCard>
        <SectionHeading title="List Sub-Accounts" description="Inspect paginated sub-account records." />
        <div className="mb-4 grid gap-3 md:grid-cols-[160px_160px_auto]">
          <input type="number" min={1} value={listPage} onChange={(event) => setListPage(Number(event.target.value))} className="input-base" placeholder="Page" />
          <input type="number" min={1} value={listLimit} onChange={(event) => setListLimit(Number(event.target.value))} className="input-base" placeholder="Limit" />
          <LoadingButton
            isLoading={listLoading}
            onClick={async () => {
              setHasAttemptedListAutoload(true);
              await onFetchList();
            }}
          >
            Refresh Sub-Accounts
          </LoadingButton>
        </div>
        <ErrorPanel error={listError} />
        {listResponse?.data ? (
          <>
            <div className="mb-4 grid gap-4 md:grid-cols-4">
              <MetricCard label="Total" value={listResponse.data.meta.total} />
              <MetricCard label="Current Page" value={listResponse.data.meta.page} />
              <MetricCard label="Limit" value={listResponse.data.meta.limit} />
              <MetricCard label="Total Pages" value={listResponse.data.meta.totalPages} />
            </div>
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">ID</th>
                    <th className="px-4 py-3 font-semibold">Account Number</th>
                    <th className="px-4 py-3 font-semibold">Account Name</th>
                  </tr>
                </thead>
                <tbody>
                  {listResponse.data.data.map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="px-4 py-4">{item.id}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{item.accountNumber}</span>
                          <CopyButton value={item.accountNumber} label="Copy number" />
                        </div>
                      </td>
                      <td className="px-4 py-4">{item.accountName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">No sub-account list loaded yet.</div>
        )}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeading title="Create Sub-Account" description="Use the account ID from the Accounts page." />
        <form onSubmit={createForm.handleSubmit(onCreate)} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-700">Account ID</span>
              <input {...createForm.register("accountId")} className="input-base" />
              <p className="text-xs text-slate-500">Use the account ID from the Accounts page.</p>
              <p className="text-xs text-rose-600">{createForm.formState.errors.accountId?.message}</p>
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium text-slate-700">Account Name</span>
              <input {...createForm.register("accountName")} className="input-base" />
              <p className="text-xs text-rose-600">{createForm.formState.errors.accountName?.message}</p>
            </label>
            <label className="space-y-2 text-sm md:max-w-xs">
              <span className="font-medium text-slate-700">Currency</span>
              <input {...createForm.register("currency")} className="input-base" />
              <p className="text-xs text-rose-600">{createForm.formState.errors.currency?.message}</p>
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <LoadingButton type="submit" isLoading={createLoading}>Create Sub-Account</LoadingButton>
            <LoadingButton type="button" variant="outline" onClick={() => createForm.reset({ accountId: "", accountName: "", currency: "NGN" })}>Clear</LoadingButton>
          </div>
        </form>
        <div className="mt-4">
          <ErrorPanel error={createError} />
        </div>
        {createResponse?.data ? (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-emerald-900">Sub-account created</p>
                <p className="mt-1 text-sm text-emerald-800">{createResponse.data.accountName}</p>
              </div>
              <StatusBadge value={createResponse.data.status} />
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Account Number</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-semibold text-slate-950">{createResponse.data.accountNumber}</span>
                  <CopyButton value={createResponse.data.accountNumber} />
                </div>
              </div>
              <div className="text-sm text-slate-700">
                <p>Bank Name: <span className="font-medium text-slate-950">{createResponse.data.bankName}</span></p>
                <p>Bank Code: <span className="font-medium text-slate-950">{createResponse.data.bankCode}</span></p>
              </div>
            </div>
          </div>
        ) : null}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeading title="Find Single Sub-Account" description="Look up a sub-account by account number." />
        <form onSubmit={lookupForm.handleSubmit(onLookup)} className="flex flex-col gap-3 md:flex-row">
          <div className="w-full md:max-w-md">
            <input {...lookupForm.register("accountNumber")} className="input-base" placeholder="Account number" />
            <p className="mt-2 text-xs text-rose-600">{lookupForm.formState.errors.accountNumber?.message}</p>
          </div>
          <LoadingButton type="submit" isLoading={lookupLoading}>Search</LoadingButton>
        </form>
        <div className="mt-4">
          <ErrorPanel error={lookupError} />
        </div>
        {lookupResponse?.data ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{lookupResponse.data.accountName}</p>
                <p className="text-sm text-slate-500">{lookupResponse.data.parentAccount.name}</p>
              </div>
              <StatusBadge value={lookupResponse.data.status} />
            </div>
            <div className="grid gap-3 text-sm text-slate-700 md:grid-cols-2">
              <p>Account Number: <span className="font-medium text-slate-950">{lookupResponse.data.accountNumber}</span></p>
              <p>Bank Name: <span className="font-medium text-slate-950">{lookupResponse.data.bankName}</span></p>
              <p>Bank Code: <span className="font-medium text-slate-950">{lookupResponse.data.bankCode}</span></p>
              <p>Type: <span className="font-medium text-slate-950">{lookupResponse.data.type}</span></p>
              <p>Currency: <span className="font-medium text-slate-950">{lookupResponse.data.currency.code}</span></p>
            </div>
          </div>
        ) : null}
      </SurfaceCard>

      <ResponsePanel title="Sub-Accounts JSON" data={{ list: listResponse, created: createResponse, lookup: lookupResponse }} />
    </div>
  );
}
