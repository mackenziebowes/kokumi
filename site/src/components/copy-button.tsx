import { Check, Copy } from "lucide-react";
import { useCopy } from "../lib/use-copy";

export interface CopyButtonProps {
  text: string | (() => string);
  label: string;
  copiedLabel?: string;
  failedLabel?: string;
  className?: string;
  iconClassName?: string;
  copiedIconClassName?: string;
  ariaLabel?: string;
  resetMs?: number;
}

export function CopyButton({
  text,
  label,
  copiedLabel = "Copied",
  failedLabel = "Copy failed",
  className,
  iconClassName = "size-3.5",
  copiedIconClassName = "size-3.5 text-[var(--band-verified-ink)]",
  ariaLabel,
  resetMs = 1800,
}: CopyButtonProps) {
  const { state, copied, copy } = useCopy(resetMs);
  const resolvedLabel = state === "copied" ? copiedLabel : state === "failed" ? failedLabel : label;

  return (
    <button
      type="button"
      onClick={() => void copy(typeof text === "function" ? text() : text)}
      aria-label={ariaLabel}
      className={className}
    >
      {copied ? (
        <Check className={copiedIconClassName} aria-hidden="true" />
      ) : (
        <Copy className={iconClassName} aria-hidden="true" />
      )}
      <span>{resolvedLabel}</span>
    </button>
  );
}
