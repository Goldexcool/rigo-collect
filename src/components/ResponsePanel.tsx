"use client";

import { ChevronDown, ChevronUp, Code2 } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";

export function ResponsePanel({
  title = "Raw JSON Response",
  data,
}: {
  title?: string;
  data?: unknown;
}) {
  const [open, setOpen] = useState(true);

  if (data === undefined) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-2 text-left text-sm font-semibold"
        >
          <Code2 className="h-4 w-4 text-slate-400" />
          {title}
          {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
        </button>
        <CopyButton value={JSON.stringify(data, null, 2)} label="Copy JSON" />
      </div>
      {open ? (
        <pre className="overflow-auto border-t border-slate-800 bg-[#020617] px-4 py-4 text-xs leading-6 text-slate-200">
          {JSON.stringify(data, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}
