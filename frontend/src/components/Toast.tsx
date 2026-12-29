"use client";

import { CheckCircle2, X } from "lucide-react";

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-[#111827]/15 bg-[#111827] px-3.5 py-2.5 text-xs font-medium text-white shadow-[0_12px_32px_-8px_rgba(17,24,39,0.45)] animate-toast-in"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
