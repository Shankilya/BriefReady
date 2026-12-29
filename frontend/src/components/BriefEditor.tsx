"use client";

import { useState } from "react";
import { Check, Copy, PencilLine, Quote, RotateCcw } from "lucide-react";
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
      const statusLabel = f.is_edited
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
        lines.push(
          `Evidence: ${f.supporting_quotes.map((q) => `"${q}"`).join(", ")}`
        );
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

  const editedCount = fields.filter((f) => f.is_edited).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Editable Project Brief
            </h3>
            {editedCount > 0 && (
              <span className="rounded-full bg-[#091324]/8 px-2 py-0.5 text-[10.5px] font-semibold text-[#091324] tabular-nums">
                {editedCount} edited
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Only verified client requirements appear as confirmed. Unresolved
            fields default to &ldquo;To be confirmed&rdquo;.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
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

      {/* Document-style brief canvas */}
      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white overflow-hidden">
        {fields.map((field) => {
          const isEditing = editingKey === field.key;
          const isTbc = field.value === "To be confirmed" && !field.is_edited;
          const accentBar =
            field.is_edited
              ? "bg-[#091324]"
              : field.status === "confirmed"
                ? "bg-emerald-500"
                : field.status === "unclear"
                  ? "bg-amber-400"
                  : "bg-purple-400";

          return (
            <div
              key={field.key}
              className="group relative pl-5 pr-4 py-4 transition hover:bg-slate-50/55"
            >
              <span
                className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full transition ${accentBar} opacity-75 group-hover:opacity-100`}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12.5px] font-semibold text-slate-900">
                    {field.label}
                  </span>
                  <StatusBadge status={field.status} size="xs" />
                  {field.is_edited && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#091324]/20 bg-[#091324]/8 px-2 py-0.5 text-[10.5px] font-semibold text-[#091324]">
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
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-800 cursor-pointer"
                        title="Revert to original verified value"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Revert</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditing(field)}
                      className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-[#162a4f] transition hover:border-slate-200 hover:bg-white cursor-pointer"
                    >
                      <PencilLine className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <div className="mt-2.5 space-y-2.5">
                  <textarea
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    rows={3}
                    aria-label={`Edit ${field.label}`}
                    className="w-full rounded-xl border border-[#091324]/25 bg-white p-3 text-[13px] leading-relaxed text-slate-900 focus:border-[#091324] focus:outline-none focus:ring-4 focus:ring-[#091324]/8"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => commitEdit(field.key)}
                      className="rounded-lg bg-[#091324] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#162a4f] cursor-pointer"
                    >
                      Save edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-1.5 space-y-2">
                  {isTbc ? (
                    <span className="inline-flex items-center rounded-md border border-dashed border-purple-300 bg-purple-50/70 px-2.5 py-1 text-[12px] font-medium italic text-purple-800">
                      To be confirmed
                    </span>
                  ) : (
                    <p className="text-[13.5px] leading-relaxed text-slate-800">
                      {field.value}
                    </p>
                  )}

                  {field.is_edited && (
                    <p className="text-[11px] text-slate-500">
                      Modified by you — visibly separated from the client&apos;s
                      original statement.
                    </p>
                  )}

                  {!field.is_edited && field.unclear_notes.length > 0 && (
                    <div className="rounded-lg border border-amber-200/80 bg-amber-50/65 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900">
                      <span className="font-semibold">Needs clarification:</span>{" "}
                      {field.unclear_notes.join(" · ")}
                    </div>
                  )}

                  {!field.is_edited && field.supporting_quotes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {field.supporting_quotes.slice(0, 4).map((q, i) => (
                        <span
                          key={i}
                          className="inline-flex max-w-full items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10.5px] text-slate-600"
                          title={q}
                        >
                          <Quote className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                          <span className="truncate">&ldquo;{q}&rdquo;</span>
                        </span>
                      ))}
                    </div>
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
