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
    dotClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    text: "Confirmed",
    classes: "bg-emerald-50/90 text-emerald-800 border-emerald-200/90",
    dotClass: "bg-emerald-500",
    Icon: CheckCircle2,
  },
  unclear: {
    text: "Unclear",
    classes: "bg-amber-50/90 text-amber-800 border-amber-200/90",
    dotClass: "bg-amber-500",
    Icon: AlertTriangle,
  },
  missing: {
    text: "Missing",
    classes: "bg-purple-50/90 text-purple-800 border-purple-200/90",
    dotClass: "bg-purple-500",
    Icon: HelpCircle,
  },
  rejected: {
    text: "Rejected",
    classes: "bg-rose-50/90 text-rose-700 border-rose-200/90",
    dotClass: "bg-rose-500",
    Icon: XCircle,
  },
};

export function StatusBadge({ status, label, size = "sm" }: StatusBadgeProps) {
  const { text, classes, Icon } = CONFIG[status];
  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[10.5px] gap-1"
      : "px-2.5 py-0.5 text-[11.5px] gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border whitespace-nowrap tracking-[-0.01em] ${classes} ${sizeClass}`}
    >
      <Icon className={size === "xs" ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"} />
      <span>{label ?? text}</span>
    </span>
  );
}
