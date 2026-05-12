 "use client";

import { ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { NestError } from "@/types/api";
import { compactMessage } from "@/utils/formatters";

export function ErrorPanel({ error }: { error?: NestError | null }) {
  const [open, setOpen] = useState(false);

  if (!error) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-sm text-rose-900">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1">
          <p className="font-semibold">
            {error.statusCode ? `Error ${error.statusCode}` : "Request Error"}
            {error.error ? ` · ${error.error}` : ""}
          </p>
            <p>{compactMessage(error.message)}</p>
          </div>
        </div>
        {error.raw ? (
          <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
            Details
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        ) : null}
      </div>
      {open && error.raw ? (
        <pre className="mt-4 overflow-auto rounded-xl border border-rose-200 bg-white px-3 py-3 text-xs leading-6 text-slate-800">
          {JSON.stringify(error.raw, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}
