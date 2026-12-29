"use client";

import { useState } from "react";
import { Check, Copy, PencilLine, RotateCcw } from "lucide-react";
import type { BriefField } from "@/types";
import { StatusBadge } from "./StatusBadge";

interface BriefEditorProps {
  fields: BriefField[];
  onUpdateField: (key: string, newValue: string) => void;
  onRevertField: (key: string) => void;
}

export function BriefEditor({
  fields,
  onUpdateField,
  onRevertField,
}: BriefEditorProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const startEditing = (field: BriefField) => {
    setEditingKey(field.key);
    setDraftValue(field.value);
  };

  const commitEdit = (key: string) => {
    onUpdateField(key, draftValue.trim() || "To be confirmed");
    setEditingKey(null);
  };

  const formatBriefForCopy = () => {
    const lines = ["BRIEFREADY — PROJECT BRIEF", "==========================", ""];
    for (const f of fields) {
      const statusLabel =
        f.is_edited
          ? "Edited by you"
          : f.status === "confirmed"
            ? "Confirmed"
            : f.status === "unclear"
              ? "Unclear"
              : "Missing";
      lines.push(`${f.label.toUpperCase()} [${statusLabel}]`);
      lines.push(f.value);
      if (f.unclear_notes.length > 0 && !f.is_edited) {
        lines.push(`Needs clarification: ${f.unclear_notes.join(" | ")}`);
      }
      if (f.supporting_quotes.length > 0 && !f.is_edited) {
        lines.push(`Evidence: ${f.supporting_quotes.map((q) => `"${q}"`).join(", ")}`);
      }
      lines.push("");
    }
    return lines.join("\n").trim();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatBriefForCopy());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Editable Project Brief
          </h3>
          <p className="text-[11px] text-slate-500">
            Only verified client requirements appear as confirmed. Unresolved fields default to &ldquo;To be confirmed&rdquo;.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Copied brief</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy brief</span>
            </>
          )}
        </button>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
        {fields.map((field) => {
          const isEditing = editingKey === field.key;
          const isTbc = field.value === "To be confirmed" && !field.is_edited;

          return (
            <div key={field.key} className="p-3.5 transition hover:bg-slate-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {field.label}
                  </span>
                  <StatusBadge status={field.status} size="xs" />
                  {field.is_edited && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#0B1528]/20 bg-[#0B1528]/8 px-2 py-0.5 text-[10px] font-semibold text-[#0B1528]">
                      <PencilLine className="h-3 w-3" />
                      Edited by you
                    </span>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1">
                    {field.is_edited && (
                      <button
                        type="button"
                        onClick={() => onRevertField(field.key)}
                        className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        title="Revert to original verified value"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Revert</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditing(field)}
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#172B4D] transition hover:bg-slate-100 cursor-pointer"
                    >
                      <PencilLine className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <div className="mt-2 space-y-2">
                  <textarea
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    rows={3}
                    aria-label={`Edit ${field.label}`}
                    className="w-full rounded-lg border border-[#0B1528]/30 bg-white p-2.5 text-xs leading-relaxed text-slate-900 focus:border-[#0B1528] focus:outline-none focus:ring-2 focus:ring-[#0B1528]/10"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => commitEdit(field.key)}
                      className="rounded-md bg-[#0B1528] px-3 py-1 text-xs font-medium text-white transition hover:bg-[#172B4D] cursor-pointer"
                    >
                      Save edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-1.5 space-y-1.5">
                  <p
                    className={`text-xs leading-relaxed ${
                      isTbc
                        ? "italic font-medium text-purple-800"
                        : "text-slate-800"
                    }`}
                  >
                    {field.value}
                  </p>

                  {field.is_edited && (
                    <p className="text-[11px] text-slate-500">
                      Modified by you — not represented as the client&apos;s original statement.
                    </p>
                  )}

                  {!field.is_edited && field.unclear_notes.length > 0 && (
                    <p className="rounded-md border border-amber-200/70 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-900">
                      <span className="font-semibold">Needs clarification:</span>{" "}
                      {field.unclear_notes.join(" · ")}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
