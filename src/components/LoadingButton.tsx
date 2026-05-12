import type { ButtonHTMLAttributes } from "react";
import clsx from "clsx";
import { LoaderCircle } from "lucide-react";

export function LoadingButton({
  isLoading,
  children,
  className = "",
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  isLoading?: boolean;
  variant?: "primary" | "secondary" | "danger" | "ghost" | "outline";
}) {
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-600",
    secondary: "bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-900",
    danger: "bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-600",
    ghost: "bg-transparent text-slate-700 hover:bg-slate-100 disabled:text-slate-400",
    outline: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:bg-white",
  };

  return (
    <button
      {...props}
      disabled={props.disabled || isLoading}
      className={clsx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      )}
    >
      {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
