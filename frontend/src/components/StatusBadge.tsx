"use client";

import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { ClassificationStatus, PointVerificationStatus } from "@/types";

interface StatusBadgeProps {
  status: ClassificationStatus | PointVerificationStatus;
  label?: string;
  size?: "sm" | "xs";
}

const CONFIG: Record<
  ClassificationStatus | PointVerificationStatus,
  {
    text: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    text: "Confirmed",
    classes: "bg-[#10B981]/10 text-[#047857] border-[#10B981]/25",
    Icon: CheckCircle2,
  },
  unclear: {
    text: "Unclear",
    classes: "bg-[#F59E0B]/10 text-[#B45309] border-[#F59E0B]/30",
    Icon: AlertTriangle,
  },
  missing: {
    text: "Missing",
    classes: "bg-[#8B5CF6]/10 text-[#6D28D9] border-[#8B5CF6]/25",
    Icon: HelpCircle,
  },
  rejected: {
    text: "Rejected",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
    Icon: XCircle,
  },
};

export function StatusBadge({ status, label, size = "sm" }: StatusBadgeProps) {
  const { text, classes, Icon } = CONFIG[status];
  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-0.5 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border whitespace-nowrap ${classes} ${sizeClass}`}
    >
      <Icon
        className={size === "xs" ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"}
      />
      <span>{label ?? text}</span>
    </span>
  );
}
