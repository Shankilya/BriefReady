"use client";

import { useState } from "react";
import { Check, Copy, FileText, PencilLine, Quote, RotateCcw } from "lucide-react";
import type { BriefField, DeliverableItem } from "@/types";
import { StatusBadge } from "./StatusBadge";
import { DeliverablesChecklist } from "./DeliverablesChecklist";

interface BriefEditorProps {
  fields: BriefField[];
  deliverables: DeliverableItem[];
  onUpdateField: (key: string, newValue: string) => void;
  onRevertField: (key: string) => void;
  onCopied?: (msg: string) => void;
}

const SPEC_SECTIONS: Array<{
  title: string;
  subtitle: string;
  keys: string[];
}> = [
  {
    title: "Project Overview",
    subtitle: "Context and core goal verified from the client request.",
    keys: ["project_overview", "project_goal"],
  },
  {
    title: "Requirements",
    subtitle: "Explicitly stated pages, features, and content ownership.",
    keys: ["confirmed_pages", "confirmed_features", "content_requirements"],
  },
  {
    title: "Timeline",
    subtitle: "Target delivery dates and launch constraints.",
    keys: ["deadline"],
  },
  {
    title: "Design Direction",
    subtitle: "Visual style, branding, and reference notes.",
    keys: ["design_direction"],
  },
  {
    title: "Pending Decisions",
    subtitle: "Items requiring client confirmation before committing scope.",
    keys: ["definition_of_completion", "hosting_and_handover", "budget"],
  },
];

export function BriefEditor({
  fields,
  deliverables,
  onUpdateField,
  onRevertField,
  onCopied,
}: BriefEditorProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const byKey = new Map(fields.map((f) => [f.key, f]));
  const editedCount = fields.filter((f) => f.is_edited).length;

  const startEditing = (field: BriefField) => {
    setEditingKey(field.key);
    setDraftValue(field.value);
  };

  const commitEdit = (key: string) => {
    onUpdateField(key, draftValue.trim() || "To be confirmed");
    setEditingKey(null);
  };

  const formatBriefForCopy = () => {
    const lines = [
      "BRIEFREADY — PROJECT SPECIFICATION BRIEF",
      "========================================",
      "",
    ];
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
      onCopied?.("Project brief copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  const renderFieldRow = (field: BriefField) => {
    const isEditing = editingKey === field.key;
    const isTbc = field.value === "To be confirmed" && !field.is_edited;

    return (
      <div
        key={field.key}
        className="group rounded-lg px-3 py-3 transition hover:bg-[#F7F8FA]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12.5px] font-semibold text-[#111827]">
              {field.label}
            </span>
            <StatusBadge status={field.status} size="xs" />
            {field.is_edited && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#6366F1]/25 bg-[#6366F1]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#4F46E5]">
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
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#64748B] transition hover:bg-slate-200/70 hover:text-[#111827] cursor-pointer"
                  title="Revert to original verified value"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Revert</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => startEditing(field)}
                className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-[#4F46E5] transition hover:border-slate-200 hover:bg-white cursor-pointer"
              >
                <PencilLine className="h-3 w-3" />
                <span>Edit</span>
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="mt-2.5 space-y-2">
            <textarea
              value={draftValue}
              onChange={(e) => setDraftValue(e.target.value)}
              rows={3}
              aria-label={`Edit ${field.label}`}
              className="w-full rounded-lg border border-[#6366F1]/40 bg-white p-2.5 text-[13px] leading-relaxed text-[#111827] focus:border-[#6366F1] focus:outline-none focus:ring-3 focus:ring-[#6366F1]/12"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => commitEdit(field.key)}
                className="rounded-md bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#4F46E5] cursor-pointer"
              >
                Save edit
              </button>
              <button
                type="button"
                onClick={() => setEditingKey(null)}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] transition hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-1.5 space-y-2">
            {isTbc ? (
              <span className="inline-flex items-center rounded-md border border-dashed border-[#8B5CF6]/40 bg-[#8B5CF6]/[0.06] px-2.5 py-1 text-xs font-medium italic text-[#6D28D9]">
                To be confirmed
              </span>
            ) : (
              <p className="text-[13.5px] leading-relaxed text-[#111827]">
                {field.value}
              </p>
            )}

            {field.is_edited && (
              <p className="text-[11px] text-[#64748B]">
                Modified by you — never presented as the client&apos;s original
                statement.
              </p>
            )}

            {!field.is_edited && field.unclear_notes.length > 0 && (
              <p className="rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/[0.07] px-2.5 py-1.5 text-[11.5px] leading-relaxed text-[#92400E]">
                <span className="font-semibold">Needs clarification:</span>{" "}
                {field.unclear_notes.join(" · ")}
              </p>
            )}

            {!field.is_edited && field.supporting_quotes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {field.supporting_quotes.slice(0, 4).map((q, i) => (
                  <span
                    key={i}
                    className="inline-flex max-w-full items-center gap-1 rounded border border-slate-200/80 bg-white px-2 py-0.5 text-[10.5px] text-[#64748B]"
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
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.03)] overflow-hidden">
      {/* Specification document header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F7F8FA]/70 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#111827]">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#111827]">
                Editable Project Brief
              </h3>
              {editedCount > 0 && (
                <span className="rounded-md bg-[#6366F1]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#4F46E5] tabular-nums">
                  {editedCount} edited
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B]">
              Project Specification Document · Click Edit on any line to revise.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111827] shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#10B981]" />
              <span className="text-[#047857]">Copied brief</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#64748B]" />
              <span>Copy brief</span>
            </>
          )}
        </button>
      </div>

      {/* Document body with clean section headings & separators */}
      <div className="divide-y divide-slate-200/80 px-4 py-2 sm:px-6">
        {SPEC_SECTIONS.slice(0, 2).map((sec) => {
          const sectionFields = sec.keys
            .map((k) => byKey.get(k))
            .filter((f): f is BriefField => Boolean(f));
          if (sectionFields.length === 0) return null;
          return (
            <section key={sec.title} className="py-5">
              <div className="mb-2 px-3">
                <h4 className="text-[13px] font-semibold tracking-tight text-[#111827]">
                  {sec.title}
                </h4>
                <p className="text-[11.5px] text-[#64748B]">{sec.subtitle}</p>
              </div>
              <div className="space-y-1">{sectionFields.map(renderFieldRow)}</div>
            </section>
          );
        })}

        {/* Deliverables section inside the specification document */}
        <section className="py-5 px-3">
          <DeliverablesChecklist items={deliverables} onCopied={onCopied} />
        </section>

        {SPEC_SECTIONS.slice(2).map((sec) => {
          const sectionFields = sec.keys
            .map((k) => byKey.get(k))
            .filter((f): f is BriefField => Boolean(f));
          if (sectionFields.length === 0) return null;
          return (
            <section key={sec.title} className="py-5">
              <div className="mb-2 px-3">
                <h4 className="text-[13px] font-semibold tracking-tight text-[#111827]">
                  {sec.title}
                </h4>
                <p className="text-[11.5px] text-[#64748B]">{sec.subtitle}</p>
              </div>
              <div className="space-y-1">{sectionFields.map(renderFieldRow)}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
