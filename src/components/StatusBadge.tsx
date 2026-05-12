import clsx from "clsx";

function getTone(value: string) {
  const normalized = value.toLowerCase();
  if (["success", "active", "completed", "credit", "approved", "connected"].some((item) => normalized.includes(item))) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (["pending", "processing"].some((item) => normalized.includes(item))) {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  }
  if (["failed", "inactive", "debit", "rejected", "error", "missing"].some((item) => normalized.includes(item))) {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
}

export function StatusBadge({ value }: { value?: string | boolean | null }) {
  const label =
    typeof value === "boolean"
      ? String(value)
      : typeof value === "string" && value.trim().length
        ? value
        : "unknown";

  return (
    <span
      className={clsx(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize",
        getTone(label),
      )}
    >
      {label}
    </span>
  );
}
