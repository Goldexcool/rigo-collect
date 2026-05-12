"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Landmark, Search, Wallet, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { getAccounts } from "@/api/accountsApi";
import { calculatePayoutFee, getBanks, initiatePayout, resolvePayoutAccount } from "@/api/payoutApi";
import { useSessionStore } from "@/components/AppProviders";
import { CopyButton } from "@/components/CopyButton";
import { ErrorPanel } from "@/components/ErrorPanel";
import { LoadingButton } from "@/components/LoadingButton";
import { ResponsePanel } from "@/components/ResponsePanel";
import { SectionHeading, SurfaceCard } from "@/components/SurfaceCard";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AccountsListResponse,
  Bank,
  InitiatePayoutResponse,
  NestError,
  PayoutFeeResponse,
  ResolveAccountResponse,
} from "@/types/api";
import { formatCurrency } from "@/utils/formatters";
import { generateUuid } from "@/utils/uuid";

const feeSchema = z.object({
  amount: z.coerce.number().gt(0, "Amount must be greater than 0"),
});

const payoutSchema = z.object({
  accountId: z.string().min(1, "Account ID is required"),
  amount: z.coerce.number().gt(0, "Amount must be greater than 0"),
  currency: z.string().min(1, "Currency is required"),
  pin: z.coerce.number().gt(0, "PIN is required"),
  destinationAccountNumber: z.string().min(1, "Destination account number is required"),
  destinationBankCode: z.string().min(1, "Destination bank code is required"),
  destinationBankName: z.string().optional(),
  destinationAccountName: z.string().optional(),
  narration: z.string().optional(),
  reference: z.string().optional(),
});

export function PayoutPage() {
  const { authConfigured, responses, setResponse, resolvedDestination, setResolvedDestination } = useSessionStore();
  const [country, setCountry] = useState("NGN");
  const [bankSearch, setBankSearch] = useState("");
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [banksLoading, setBanksLoading] = useState(false);
  const [resolveLoading, setResolveLoading] = useState(false);
  const [feeLoading, setFeeLoading] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [accountsError, setAccountsError] = useState<NestError | null>(null);
  const [banksError, setBanksError] = useState<NestError | null>(null);
  const [resolveError, setResolveError] = useState<NestError | null>(null);
  const [feeError, setFeeError] = useState<NestError | null>(null);
  const [payoutError, setPayoutError] = useState<NestError | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [banksLoadedCountry, setBanksLoadedCountry] = useState<string | null>(null);
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [useManualBankCode, setUseManualBankCode] = useState(false);
  const [manualBankCode, setManualBankCode] = useState("");
  const [hasAttemptedAccountsAutoload, setHasAttemptedAccountsAutoload] = useState(false);
  const [hasAttemptedBanksAutoload, setHasAttemptedBanksAutoload] = useState(false);

  const accountsResponse = responses.accounts as AccountsListResponse | undefined;
  const banksResponse = responses.payoutBanks as Bank[] | { data?: Bank[] } | undefined;
  const availableAccounts = useMemo(
    () =>
      (accountsResponse?.data ?? []).filter(
        (account): account is AccountsListResponse["data"][number] =>
          Boolean(account) && typeof account.id === "string" && typeof account.name === "string",
      ),
    [accountsResponse],
  );
  const banks = useMemo(() => {
    if (Array.isArray(banksResponse)) {
      return banksResponse
        .map((bank) => ({
          name: typeof bank?.name === "string" ? bank.name : "",
          code: typeof bank?.code === "string" ? bank.code : "",
        }))
        .filter((bank) => bank.name || bank.code)
        .sort((left, right) => left.name.localeCompare(right.name));
    }
    if (banksResponse && typeof banksResponse === "object" && Array.isArray(banksResponse.data)) {
      return banksResponse.data
        .map((bank) => ({
          name: typeof bank?.name === "string" ? bank.name : "",
          code: typeof bank?.code === "string" ? bank.code : "",
        }))
        .filter((bank) => bank.name || bank.code)
        .sort((left, right) => left.name.localeCompare(right.name));
    }
    return [];
  }, [banksResponse]);
  const activeBanks = useMemo(() => (banksLoadedCountry === country ? banks : []), [banks, banksLoadedCountry, country]);

  const resolvedAccount = responses.payoutResolved as ResolveAccountResponse | undefined;
  const feeResponse = responses.payoutFee as PayoutFeeResponse | undefined;
  const payoutResponse = responses.payoutInitiate as InitiatePayoutResponse | undefined;

  const feeForm = useForm<z.infer<typeof feeSchema>>({
    resolver: zodResolver(feeSchema),
    defaultValues: { amount: 0 },
  });

  const payoutForm = useForm<z.infer<typeof payoutSchema>>({
    resolver: zodResolver(payoutSchema),
    defaultValues: {
      accountId: "",
      amount: 0,
      currency: "NGN",
      pin: 0,
      destinationAccountNumber: "",
      destinationBankCode: "",
      destinationBankName: "",
      destinationAccountName: "",
      narration: "",
      reference: "",
    },
  });
  const watchedAccountId = payoutForm.watch("accountId");
  const watchedReference = payoutForm.watch("reference");

  const filteredBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();
    return activeBanks.filter((bank) => {
      const name = bank.name.toLowerCase();
      const code = bank.code.toLowerCase();

      return !query || name.includes(query) || code.includes(query);
    });
  }, [activeBanks, bankSearch]);

  const selectedSourceAccount = useMemo(
    () => availableAccounts.find((account) => account.id === watchedAccountId) ?? null,
    [availableAccounts, watchedAccountId],
  );
  const effectiveBankCode = useMemo(
    () => (useManualBankCode ? manualBankCode.trim() : selectedBank?.code?.trim() || ""),
    [manualBankCode, selectedBank, useManualBankCode],
  );
  const trimmedAccountNumber = payoutForm.watch("destinationAccountNumber")?.trim() || "";
  const resolvePayloadPreview = useMemo(
    () => ({
      accountNumber: trimmedAccountNumber,
      bankCode: effectiveBankCode,
    }),
    [effectiveBankCode, trimmedAccountNumber],
  );

  useEffect(() => {
    if (resolvedAccount) {
      payoutForm.setValue("destinationAccountNumber", resolvedAccount.accountNumber);
      payoutForm.setValue("destinationAccountName", resolvedAccount.accountName);
      payoutForm.setValue("destinationBankCode", resolvedAccount.bankCode);
    }
  }, [payoutForm, resolvedAccount]);

  useEffect(() => {
    payoutForm.setValue("destinationBankCode", effectiveBankCode, { shouldValidate: Boolean(effectiveBankCode) });
    payoutForm.setValue("destinationBankName", useManualBankCode ? "" : selectedBank?.name || "");
  }, [effectiveBankCode, payoutForm, selectedBank, useManualBankCode]);

  useEffect(() => {
    if (selectedSourceAccount && !payoutForm.getValues("currency")) {
      payoutForm.setValue("currency", selectedSourceAccount.currency.code);
    }
  }, [payoutForm, selectedSourceAccount]);

  const onFetchAccounts = useCallback(async () => {
    setAccountsLoading(true);
    setAccountsError(null);
    try {
      const result = await getAccounts(country);
      setResponse("accounts", result);
    } catch (nextError) {
      setAccountsError(nextError as NestError);
    } finally {
      setAccountsLoading(false);
    }
  }, [country, setResponse]);

  useEffect(() => {
    if (!authConfigured || hasAttemptedAccountsAutoload || availableAccounts.length || accountsLoading) {
      return;
    }

    setHasAttemptedAccountsAutoload(true);
    void onFetchAccounts();
  }, [authConfigured, availableAccounts.length, accountsLoading, hasAttemptedAccountsAutoload, onFetchAccounts]);

  const onFetchBanks = useCallback(async () => {
    setBanksLoading(true);
    setBanksError(null);
    try {
      const result = await getBanks(country);
      setResponse("payoutBanks", result);
      setBanksLoadedCountry(country);
    } catch (nextError) {
      setBanksError(nextError as NestError);
    } finally {
      setBanksLoading(false);
    }
  }, [country, setResponse]);

  useEffect(() => {
    if (!authConfigured || banksLoading || hasAttemptedBanksAutoload) {
      return;
    }

    if (banksLoadedCountry !== country || !activeBanks.length) {
      setHasAttemptedBanksAutoload(true);
      void onFetchBanks();
    }
  }, [activeBanks.length, authConfigured, banksLoadedCountry, banksLoading, country, hasAttemptedBanksAutoload, onFetchBanks]);

  useEffect(() => {
    if (!selectedBank) {
      return;
    }

    const refreshedBank = activeBanks.find((bank) => bank.code === selectedBank.code) ?? null;
    if (!refreshedBank) {
      setSelectedBank(null);
      return;
    }

    if (refreshedBank.name !== selectedBank.name || refreshedBank.code !== selectedBank.code) {
      setSelectedBank(refreshedBank);
    }
  }, [activeBanks, selectedBank]);

  function applyBank(bank: Bank) {
    setSelectedBank(bank);
    setBankSearch(`${bank.name} — ${bank.code}`);
    setUseManualBankCode(false);
    setManualBankCode("");
    payoutForm.clearErrors("destinationBankCode");
    setResolvedDestination(null);
    payoutForm.setValue("destinationAccountName", "");
  }

  async function onResolveAccount() {
    const accountNumber = payoutForm.getValues("destinationAccountNumber").trim();
    const bankCode = effectiveBankCode.trim();

    payoutForm.setValue("destinationAccountNumber", accountNumber, { shouldValidate: true });
    payoutForm.setValue("destinationBankCode", bankCode, { shouldValidate: true });

    if (!accountNumber) {
      payoutForm.setError("destinationAccountNumber", {
        type: "manual",
        message: "Enter an account number.",
      });
      return;
    }

    if (!bankCode) {
      payoutForm.setError("destinationBankCode", {
        type: "manual",
        message: useManualBankCode ? "Enter a bank code." : "Select a destination bank.",
      });
      return;
    }

    setResolveLoading(true);
    setResolveError(null);
    try {
      const result = await resolvePayoutAccount({ accountNumber, bankCode });
      setResponse("payoutResolved", result);
      setResolvedDestination({
        accountNumber: result.accountNumber,
        bankCode: result.bankCode,
        accountName: result.accountName,
        bankName: selectedBank?.name || "",
      });
    } catch (nextError) {
      setResolveError(nextError as NestError);
      payoutForm.setValue("destinationAccountName", "");
      setResolvedDestination(null);
    } finally {
      setResolveLoading(false);
    }
  }

  async function onCalculateFee(values: z.infer<typeof feeSchema>) {
    setFeeLoading(true);
    setFeeError(null);
    try {
      const result = await calculatePayoutFee(values);
      setResponse("payoutFee", result);
    } catch (nextError) {
      setFeeError(nextError as NestError);
    } finally {
      setFeeLoading(false);
    }
  }

  async function doInitiate(values: z.infer<typeof payoutSchema>) {
    setPayoutLoading(true);
    setPayoutError(null);
    try {
      const result = await initiatePayout({
        accountId: values.accountId,
        amount: values.amount,
        currency: values.currency,
        pin: values.pin,
        narration: values.narration || undefined,
        reference: values.reference || undefined,
        destination: {
          accountNumber: values.destinationAccountNumber,
          bankCode: values.destinationBankCode,
          bankName: values.destinationBankName || undefined,
          accountName: values.destinationAccountName || undefined,
        },
      });
      setResponse("payoutInitiate", result);
      setConfirming(false);
    } catch (nextError) {
      setPayoutError(nextError as NestError);
    } finally {
      setPayoutLoading(false);
    }
  }

  function syncAmountForFee(amount: number) {
    feeForm.setValue("amount", amount);
  }

  function useResolvedForPayout() {
    if (!resolvedDestination) {
      return;
    }

    payoutForm.setValue("destinationAccountNumber", resolvedDestination.accountNumber, { shouldValidate: true });
    payoutForm.setValue("destinationBankCode", resolvedDestination.bankCode, { shouldValidate: true });
    payoutForm.setValue("destinationBankName", resolvedDestination.bankName || "");
    payoutForm.setValue("destinationAccountName", resolvedDestination.accountName || "");
  }

  return (
    <div className="space-y-4">
      <SurfaceCard>
        <SectionHeading
          title="Single Payout to Bank Account"
          description="Search a bank, resolve the beneficiary account, review the fee, and submit one clean payout flow."
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <p className="text-lg font-semibold text-slate-950">Step 1: Select Destination Bank</p>
                <p className="mt-1 text-sm text-slate-600">Load the bank directory, search by name or code, and choose the destination bank.</p>
              </div>

              <div className="grid gap-4 md:grid-cols-[140px_auto]">
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Country</span>
                  <input
                    value={country}
                    onChange={(event) => {
                      const nextCountry = event.target.value.toUpperCase().trim();
                      setCountry(nextCountry);
                      setSelectedBank(null);
                      setBankSearch("");
                      setResolvedDestination(null);
                      setHasAttemptedBanksAutoload(false);
                    }}
                    className="input-base"
                    placeholder="NGN"
                  />
                </label>
                <div className="flex items-end">
                  <LoadingButton
                    isLoading={banksLoading}
                    onClick={async () => {
                      setHasAttemptedBanksAutoload(true);
                      await onFetchBanks();
                    }}
                    className="w-full md:w-auto"
                  >
                    Refresh Banks
                  </LoadingButton>
                </div>
              </div>
              <ErrorPanel error={banksError} />

              <div className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">Searchable Bank Picker</span>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={bankSearch}
                    onChange={(event) => setBankSearch(event.target.value)}
                    disabled={useManualBankCode}
                    className="input-base pl-10"
                    placeholder={useManualBankCode ? "Manual bank code mode enabled" : "Search by bank name or code"}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Search by bank name or bank code. The selected bank code will be used for account resolution.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white">
                {useManualBankCode ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    Bank picker is disabled while manual bank code mode is enabled.
                  </div>
                ) : banksLoading ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">Loading banks...</div>
                ) : !activeBanks.length ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    {banksLoadedCountry === country
                      ? "No banks were returned for this country."
                      : "Banks will appear here once the directory loads."}
                  </div>
                ) : filteredBanks.length ? (
                  <div className="max-h-72 overflow-y-auto p-2">
                    {filteredBanks.map((bank) => {
                      const isSelected = !useManualBankCode && selectedBank?.code === bank.code;
                      return (
                        <button
                          key={bank.code}
                          type="button"
                          onClick={() => applyBank(bank)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition ${
                            isSelected
                              ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span className="font-medium">{bank.name} — {bank.code}</span>
                          {isSelected ? <Check className="h-4 w-4" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    No banks match this search.
                  </div>
                )}
              </div>

              {selectedBank && !useManualBankCode ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Selected bank</p>
                    <p className="mt-1 text-sm font-semibold text-slate-950">{selectedBank.name}</p>
                    <p className="mt-1 text-xs text-slate-600">Bank code: {selectedBank.code}</p>
                  </div>
                  <LoadingButton
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setSelectedBank(null);
                      setBankSearch("");
                      payoutForm.setValue("destinationBankCode", "");
                      payoutForm.setValue("destinationBankName", "");
                      setResolvedDestination(null);
                    }}
                    className="text-slate-600"
                  >
                    <X className="h-4 w-4" />
                    Clear Bank
                  </LoadingButton>
                </div>
              ) : null}

              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-3">
                <label className="flex items-center gap-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={useManualBankCode}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      setUseManualBankCode(enabled);
                      setResolvedDestination(null);
                      if (enabled) {
                        setSelectedBank(null);
                      } else {
                        setManualBankCode("");
                      }
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Use manual bank code instead
                </label>
                {useManualBankCode ? (
                  <div className="mt-3">
                    <input
                      value={manualBankCode}
                      onChange={(event) => setManualBankCode(event.target.value)}
                      className="input-base"
                      placeholder="Enter bank code manually"
                    />
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <p className="text-lg font-semibold text-slate-950">Step 2: Resolve Beneficiary Account</p>
                <p className="mt-1 text-sm text-slate-600">Resolve the destination account before initiating payout.</p>
              </div>

              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Account Number</span>
                  <input
                    {...payoutForm.register("destinationAccountNumber", {
                      onChange: () => {
                        setResolvedDestination(null);
                        payoutForm.setValue("destinationAccountName", "");
                      },
                    })}
                    className="input-base"
                    placeholder="Enter beneficiary account number"
                  />
                  <p className="text-xs text-slate-500">
                    Enter the beneficiary account number, then resolve before initiating payout.
                  </p>
                  <p className="text-xs text-rose-600">{payoutForm.formState.errors.destinationAccountNumber?.message}</p>
                </label>
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Selected Bank Code</span>
                  <input
                    value={effectiveBankCode}
                    readOnly={!useManualBankCode}
                    onChange={(event) => setManualBankCode(event.target.value)}
                    className="input-base bg-white"
                    placeholder={useManualBankCode ? "Enter bank code" : "Select a bank first"}
                  />
                  <p className="text-xs text-slate-500">
                    {useManualBankCode
                      ? "Manual bank code mode is enabled."
                      : selectedBank
                        ? `${selectedBank.name} — ${selectedBank.code}`
                        : "Bank code will populate from the selected bank."}
                  </p>
                  <p className="text-xs text-rose-600">{payoutForm.formState.errors.destinationBankCode?.message}</p>
                </label>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Resolve Payload Preview</p>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
{JSON.stringify(resolvePayloadPreview, null, 2)}
                </pre>
              </div>

              <div className="flex flex-wrap gap-3">
                <LoadingButton
                  type="button"
                  isLoading={resolveLoading}
                  onClick={onResolveAccount}
                  className="w-full md:w-auto"
                >
                  Resolve Account
                </LoadingButton>
              </div>

              <ErrorPanel error={resolveError} />
              {resolveError ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  The resolve request reached the staging API, but that service rejected this bank and account combination.
                  Re-select the bank, confirm the account number, and retry. If it still fails with a `500`, the issue is upstream in staging.
                </div>
              ) : null}

              {resolvedDestination ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-emerald-900">Resolved beneficiary</p>
                      <p className="mt-2 text-base font-semibold text-slate-950">{resolvedDestination.accountName}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {resolvedDestination.accountNumber} · {resolvedDestination.bankCode}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {resolvedDestination.bankName || "Bank name unavailable"}
                      </p>
                    </div>
                    <LoadingButton type="button" variant="outline" onClick={useResolvedForPayout}>
                      Use for payout
                    </LoadingButton>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <p className="text-lg font-semibold text-slate-950">Step 3: Calculate Fee</p>
                <p className="mt-1 text-sm text-slate-600">Check payout charges before you proceed.</p>
              </div>

              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Amount</span>
                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-semibold text-slate-500">₦</span>
                      <input
                        type="number"
                        step="0.01"
                        {...payoutForm.register("amount", {
                          valueAsNumber: true,
                          onChange: (event) => syncAmountForFee(Number(event.target.value) || 0),
                        })}
                        className="w-full bg-transparent text-xl font-semibold text-slate-950 outline-none"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    {feeResponse?.data
                      ? `Payout fee: ${formatCurrency(feeResponse.data.fee)} · VAT: ${formatCurrency(feeResponse.data.vat)}`
                      : "Calculate the payout fee before you proceed."}
                  </p>
                  <p className="text-xs text-rose-600">{payoutForm.formState.errors.amount?.message}</p>
                </label>
                <div className="flex items-end">
                  <LoadingButton
                    type="button"
                    variant="outline"
                    isLoading={feeLoading}
                    onClick={feeForm.handleSubmit(onCalculateFee)}
                    className="w-full md:w-auto"
                  >
                    Check Fee
                  </LoadingButton>
                </div>
              </div>
              <ErrorPanel error={feeError} />
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <p className="text-lg font-semibold text-slate-950">Step 4: Initiate Payout</p>
                <p className="mt-1 text-sm text-slate-600">Choose the source account, confirm the destination, then submit the payout.</p>
              </div>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">Source Account</span>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-slate-50 p-2 text-slate-600 ring-1 ring-slate-200">
                        <Wallet className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_132px_auto]">
                          <select
                            value={watchedAccountId}
                            onChange={(event) => {
                              const nextAccount = availableAccounts.find((account) => account.id === event.target.value) ?? null;
                              payoutForm.setValue("accountId", event.target.value, { shouldValidate: true });
                              if (nextAccount) {
                                payoutForm.setValue("currency", nextAccount.currency.code, { shouldValidate: true });
                              }
                            }}
                            className="input-base min-w-0"
                            disabled={accountsLoading || !availableAccounts.length}
                          >
                            <option value="">
                              {accountsLoading
                                ? "Loading business accounts..."
                                : availableAccounts.length
                                  ? "Select preferred source account"
                                  : "No business accounts loaded"}
                            </option>
                            {availableAccounts.map((account) => (
                              <option key={account.id} value={account.id}>
                                {account.name} · {formatCurrency(account.balance, account.currency.code)}
                              </option>
                            ))}
                          </select>
                          <input
                            {...payoutForm.register("currency")}
                            className="input-base text-center"
                            placeholder="NGN"
                          />
                          <LoadingButton
                            type="button"
                            variant="outline"
                            isLoading={accountsLoading}
                            onClick={async () => {
                              setHasAttemptedAccountsAutoload(true);
                              await onFetchAccounts();
                            }}
                            className="w-full md:w-auto"
                          >
                            Refresh
                          </LoadingButton>
                        </div>
                        <p className="text-xs text-slate-500">
                          Pull your active business accounts here, then choose the one you want to debit for this payout.
                        </p>
                        <p className="text-xs text-rose-600">{payoutForm.formState.errors.accountId?.message}</p>
                      </div>
                    </div>

                    {selectedSourceAccount ? (
                      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Selected account</p>
                          <p className="mt-2 text-sm font-semibold text-slate-950">{selectedSourceAccount.name}</p>
                          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                            <span className="truncate">{selectedSourceAccount.id}</span>
                            <CopyButton value={selectedSourceAccount.id} label="Copy ID" />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Balance</p>
                          <p className="mt-2 text-sm font-semibold text-slate-950">
                            {formatCurrency(selectedSourceAccount.balance, selectedSourceAccount.currency.code)}
                          </p>
                          <div className="mt-2">
                            <StatusBadge value={selectedSourceAccount.status} />
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Collection account</p>
                          <p className="mt-2 text-sm font-semibold text-slate-950">
                            {selectedSourceAccount.accountAddress[0]?.accountName || "No address on file"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {selectedSourceAccount.accountAddress[0]
                              ? `${selectedSourceAccount.accountAddress[0].accountNumber} · ${selectedSourceAccount.accountAddress[0].bankName}`
                              : "Fetch accounts to inspect linked account addresses."}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                        Select a business account to use as the payout source. We’ll keep its ID and currency synced into the form.
                      </div>
                    )}
                  </div>
                </div>
              </label>

              <input type="hidden" {...payoutForm.register("accountId")} />
              {accountsError ? <ErrorPanel error={accountsError} /> : null}

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Destination Account Number</span>
                  <input
                    value={payoutForm.watch("destinationAccountNumber") || ""}
                    readOnly
                    className="input-base bg-white"
                    placeholder="Resolve beneficiary first"
                  />
                </label>
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Destination Bank</span>
                  <input
                    value={payoutForm.watch("destinationBankName") || (selectedBank ? `${selectedBank.name} — ${selectedBank.code}` : "")}
                    readOnly
                    className="input-base bg-white"
                    placeholder="Select and resolve destination bank"
                  />
                </label>
              </div>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">Account Name</span>
                <input
                  {...payoutForm.register("destinationAccountName")}
                  className="input-base bg-white"
                  readOnly
                  placeholder="Resolved beneficiary name"
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">Narration</span>
                <textarea
                  {...payoutForm.register("narration")}
                  className="textarea-base min-h-24 bg-white"
                  placeholder="Enter narration"
                />
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">Reference</span>
                  <div className="flex flex-col gap-3 md:flex-row">
                    <input
                      {...payoutForm.register("reference")}
                      className="input-base bg-white"
                      placeholder="Recommended for reconciliation"
                    />
                    <LoadingButton type="button" variant="outline" onClick={() => payoutForm.setValue("reference", generateUuid())}>
                      Generate
                    </LoadingButton>
                  </div>
                </label>
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">PIN</span>
                  <input
                    type="password"
                    {...payoutForm.register("pin", { valueAsNumber: true })}
                    className="input-base bg-white"
                    placeholder="Required to proceed"
                  />
                  <p className="text-xs text-rose-600">{payoutForm.formState.errors.pin?.message}</p>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              This will hit the staging payout endpoint. Resolve the destination account first, then review the confirmation details before sending.
            </div>

            <div className="flex flex-wrap gap-3">
              <LoadingButton type="button" isLoading={payoutLoading} onClick={payoutForm.handleSubmit(() => setConfirming(true))}>
                Proceed
              </LoadingButton>
              <LoadingButton
                type="button"
                variant="outline"
                onClick={() => {
                  payoutForm.reset({
                    accountId: "",
                    amount: 0,
                    currency: "NGN",
                    pin: 0,
                    destinationAccountNumber: "",
                    destinationBankCode: "",
                    destinationBankName: "",
                    destinationAccountName: "",
                    narration: "",
                    reference: "",
                  });
                  setSelectedBank(null);
                  setBankSearch("");
                  setManualBankCode("");
                  setUseManualBankCode(false);
                  setResolvedDestination(null);
                }}
              >
                Clear
              </LoadingButton>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-lg font-semibold text-slate-950">Payout Summary</p>
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Destination Bank</p>
                    <p className="mt-2 text-sm font-medium text-slate-950">
                    {selectedBank?.name || payoutForm.watch("destinationBankName") || "Not selected yet"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Account Number</p>
                  <p className="mt-2 text-sm font-medium text-slate-950">{payoutForm.watch("destinationAccountNumber") || "Not entered yet"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Account Name</p>
                  <p className="mt-2 text-sm font-medium text-slate-950">{payoutForm.watch("destinationAccountName") || "Resolve to load name"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Amount + Fees</p>
                  <p className="mt-2 text-sm font-medium text-slate-950">
                    {feeResponse?.data
                      ? formatCurrency(feeResponse.data.total, payoutForm.watch("currency") || "NGN")
                      : payoutForm.watch("amount")
                        ? formatCurrency(Number(payoutForm.watch("amount")), payoutForm.watch("currency") || "NGN")
                        : "Enter amount"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Reference</p>
                  <div className="mt-2 flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-slate-950">
                      {watchedReference || "Not generated yet"}
                    </p>
                    {watchedReference ? <CopyButton value={watchedReference} label="Copy" /> : null}
                  </div>
                </div>
              </div>
            </div>

            {resolvedDestination ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-white p-2 text-emerald-700 ring-1 ring-emerald-200">
                    <Landmark className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Resolved beneficiary</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{resolvedDestination.accountName}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {resolvedDestination.accountNumber} · {resolvedDestination.bankCode}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {payoutResponse?.data ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Payout initiated</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-950">{payoutResponse.data.reference}</span>
                      <CopyButton value={payoutResponse.data.reference} label="Copy reference" />
                    </div>
                    <p className="mt-2 text-sm text-emerald-800">
                      The request has been accepted by staging. Final settlement may still be processing, so use the reference to confirm the eventual status in Transactions.
                    </p>
                  </div>
                  <StatusBadge value={payoutResponse.data.status} />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-4">
          <ErrorPanel error={payoutError} />
        </div>

        {confirming ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-base font-semibold text-slate-950">Confirm payout submission</p>
            <p className="mt-1 text-sm text-slate-600">
              You are about to send {formatCurrency(Number(payoutForm.getValues("amount") || 0), payoutForm.getValues("currency") || "NGN")}
              {" "}to{" "}
              <span className="font-medium text-slate-950">
                {payoutForm.getValues("destinationAccountName") || "the resolved beneficiary"}
              </span>.
            </p>
            <div className="mt-4 flex gap-3">
              <LoadingButton isLoading={payoutLoading} onClick={payoutForm.handleSubmit(doInitiate)}>
                Confirm
              </LoadingButton>
              <LoadingButton type="button" variant="outline" onClick={() => setConfirming(false)}>
                Cancel
              </LoadingButton>
            </div>
          </div>
        ) : null}
      </SurfaceCard>

      <ResponsePanel title="Payout JSON" data={{ banks, resolvedAccount, feeResponse, payoutResponse }} />
    </div>
  );
}
