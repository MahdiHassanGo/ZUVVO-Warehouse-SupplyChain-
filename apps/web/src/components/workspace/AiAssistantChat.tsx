"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Database,
  Loader2,
  Send,
  Users,
  Warehouse,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { useLang } from "./i18n";
import type { AssistantMessageRow, EmbeddingStatusRow, WarehouseRow } from "./types";

const STARTER_PROMPTS = [
  {
    label: "Top customers & dispatches",
    question: "Who are my top customers by dispatched volume and recent orders?",
    icon: Users,
  },
  {
    label: "Low stock & reorder list",
    question: "Which products are below their minimum stock level and what should we reorder?",
    icon: AlertTriangle,
  },
  {
    label: "60-day dormant stock",
    question: "Show products with no stock ledger movement in the last 60 days.",
    icon: Clock,
  },
  {
    label: "Warehouse receiving SOP",
    question: "Explain our warehouse receiving and inspection procedure.",
    icon: BookOpen,
  },
];

const QUICK_CHIPS = [
  "Who are my top customers?",
  "Summarize stock across all warehouses",
  "Which suppliers have open POs?",
  "Compare last 30 days inventory movement vs prior month",
];

function formatRouteLabel(route: AssistantMessageRow["route_used"]): string {
  if (route === "sql") return "Live SQL";
  if (route === "vector") return "Knowledge RAG";
  return "Hybrid RAG";
}

function formatProviderLabel(mode: string): string {
  const m = mode.toLowerCase();
  if (m === "openrouter") return "OpenRouter AI";
  if (m === "deepseek") return "DeepSeek";
  if (m === "cached") return "Cached AI";
  if (m === "deterministic_fallback") return "Ledger Engine";
  return mode;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text
    .split(/(`[^`]+`|\*\*[^*]+\*\*|(?<![A-Za-z0-9])_[^_]+_(?![A-Za-z0-9]))/g)
    .filter(Boolean);
  return tokens.map((tok, i) => {
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length >= 2) {
      return (
        <code
          key={i}
          className="rounded bg-[var(--surface-tint)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--ink)]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length >= 4) {
      return (
        <strong key={i} className="font-semibold text-[var(--ink)]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("_") && tok.endsWith("_") && tok.length >= 2) {
      return (
        <span key={i} className="text-[var(--ink-muted)]">
          {tok.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(line.trim());
}

function MarkdownContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (line === "---" || line === "***") {
      blocks.push(<hr key={i} className="border-[var(--border)] my-3" />);
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const cls =
        level <= 2
          ? "text-base font-semibold text-[var(--ink)] pt-1"
          : "text-sm font-semibold text-[var(--ink)] pt-1";
      blocks.push(
        <div key={i} className={cls}>
          {renderInline(headingText)}
        </div>
      );
      i += 1;
      continue;
    }

    // Markdown table block
    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-[var(--ink-secondary)]">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3 py-2 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-[var(--border)] last:border-0">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 font-sans tabular-nums text-[var(--ink)]">
                      {renderInline(row[cIdx] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <div
          key={`qt-${i}`}
          className="rounded-r-lg border-l-2 border-[var(--accent)] bg-[var(--surface-lavender)] px-3 py-2 text-xs text-[var(--ink)]"
        >
          {renderInline(quoteLines.join(" "))}
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1.5 text-sm leading-6 text-[var(--ink-secondary)]">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 space-y-1.5 text-sm leading-6 text-[var(--ink-secondary)]">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph block
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      lines[i].trim() !== "---"
    ) {
      if (lines[i].trim().includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        break;
      }
      para.push(lines[i].trim());
      i += 1;
    }
    if (para.length > 0) {
      blocks.push(
        <p key={`p-${i}`} className="text-sm leading-6 text-[var(--ink-secondary)]">
          {renderInline(para.join(" "))}
        </p>
      );
    }
  }

  return <div className="space-y-3">{blocks}</div>;
}

function AssistantSources({ citations }: { citations: AssistantMessageRow["citations"] }) {
  const { tx, num } = useLang();
  const [open, setOpen] = useState(false);
  if (citations.length === 0) return null;

  return (
    <div className="pt-2 border-t border-[var(--border)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
      >
        <Database className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
        <span>
          {open ? tx("Hide verified sources") : tx("View verified sources")} ({num(citations.length)})
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {citations.map((c, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px]"
            >
              <div className="min-w-0 truncate">
                <span className="font-mono text-[var(--accent)]">{c.source_type}</span>
                <span className="mx-1.5 text-[var(--ink-muted)]">·</span>
                <span className="text-[var(--ink)]">{c.ref}</span>
              </div>
              {c.summary ? (
                <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">{c.summary}</span>
              ) : typeof c.similarity === "number" && c.similarity > 0 ? (
                <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                  {(c.similarity * 100).toFixed(0)}% match
                </span>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AiAssistantChat({
  assistantHistory,
  embeddingStatus,
  warehouses = [],
  starterQuestions,
  sectorLabel,
  onReload,
  onNotify,
}: {
  assistantHistory: AssistantMessageRow[];
  embeddingStatus: EmbeddingStatusRow | null;
  warehouses?: WarehouseRow[];
  starterQuestions?: Array<{ label: string; question: string }>;
  sectorLabel?: string;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const { lang, tx, tr, num } = useLang();
  const [question, setQuestion] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [asking, setAsking] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const orderedMessages = useMemo(() => [...assistantHistory].reverse(), [assistantHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [orderedMessages.length, pendingQuestion]);

  async function sendPrompt(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setPendingQuestion(trimmed);
    setQuestion("");
    try {
      await apiFetch("/api/v1/ai/assistant/query", {
        method: "POST",
        body: JSON.stringify({
          question: trimmed,
          warehouse_id: warehouseId || null,
          preferred_language: lang,
        }),
      });
      await onReload();
    } catch (err) {
      setQuestion(trimmed);
      onNotify(err instanceof Error ? err.message : "Assistant query failed");
    } finally {
      setPendingQuestion(null);
      setAsking(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendPrompt(question);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(question);
    }
  }

  async function copyAnswer(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      onNotify("Clipboard permission unavailable");
    }
  }

  return (
    <section
      aria-label="ZUVVO Operations Chat"
      className="flex flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)]"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-tint)]/65 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00105B] text-[#FCF9EC]">
            <Bot className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              {tx("ZUVVO Operations Assistant")}{sectorLabel ? ` · ${sectorLabel}` : ""}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {tr("Live stock + company knowledge assistant", "লাইভ মজুদ ও কোম্পানি ডকুমেন্ট ভিত্তিক এআই")}
              {embeddingStatus
                ? tr(` · ${embeddingStatus.total_records} indexed records`, ` · ${num(embeddingStatus.total_records)} ইন্ডেক্সড তথ্য`)
                : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {warehouses.length > 0 && (
            <label className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs">
              <Warehouse className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
              <select
                aria-label="Filter assistant by warehouse"
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="bg-transparent text-xs text-[var(--ink)] focus:outline-none cursor-pointer"
              >
                <option value="">{tx("All warehouses")}</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Scrollable conversation thread */}
      <div className="flex-1 h-[460px] sm:h-[520px] overflow-y-auto px-4 py-5 sm:px-6 space-y-6 bg-[var(--bg)]/40">
        {orderedMessages.length === 0 && !pendingQuestion ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]">
              <Bot className="h-5 w-5 text-[var(--accent)]" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 text-base font-medium text-[var(--ink)]">
              {tx("Ask about live stock, top customers, POs, or SOPs")}
            </h3>
            <p className="mt-1 max-w-md text-xs leading-5 text-[var(--ink-muted)]">
              {tr(
                "Every answer combines authorized SQL warehouse balances with semantic search across your company documents.",
                "প্রতিটি উত্তর আপনার কোম্পানির আসল গুদাম স্টক ও নথিপত্র যাচাই করে তৈরি করা হয়।"
              )}
            </p>
            <div className="mt-5 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
              {(starterQuestions && starterQuestions.length
                ? starterQuestions.map((s, idx) => ({
                    ...s,
                    icon: STARTER_PROMPTS[idx % STARTER_PROMPTS.length].icon,
                  }))
                : STARTER_PROMPTS
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => void sendPrompt(item.question)}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left transition-colors hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.5} />
                    <div>
                      <div className="text-xs font-medium text-[var(--ink)]">{item.label}</div>
                      <div className="mt-0.5 text-[11px] leading-4 text-[var(--ink-muted)]">
                        {item.question}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          orderedMessages.map((m) => (
            <div key={m.id} className="space-y-3">
              {/* User message bubble */}
              <div className="flex justify-end">
                <div className="max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-br-sm border border-[#C9B5E0]/25 bg-[#00105B] px-4 py-2.5 text-sm text-[#FCF9EC]">
                  <p className="leading-6 whitespace-pre-wrap">{m.question}</p>
                  {m.created_at && (
                    <div className="mt-1 text-right font-mono text-[10px] text-[#C9B5E0]/80">
                      {formatTime(m.created_at)}
                    </div>
                  )}
                </div>
              </div>

              {/* Assistant detailed response */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] sm:flex">
                  <Bot className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1 max-w-[96%] sm:max-w-[88%] rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                        {formatRouteLabel(m.route_used)}
                      </span>
                      <span className="rounded-md bg-[var(--surface-tint)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                        {formatProviderLabel(m.provider_mode)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyAnswer(m.id, m.answer)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--ink-muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#157F59]" strokeWidth={1.5} /> {tx("Copied")}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} /> {tx("Copy")}
                        </>
                      )}
                    </button>
                  </div>

                  <MarkdownContent content={m.answer} />
                  <AssistantSources citations={m.citations} />
                </div>
              </div>
            </div>
          ))
        )}

        {pendingQuestion && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <div className="max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-br-sm border border-[#C9B5E0]/25 bg-[#00105B] px-4 py-2.5 text-sm text-[#FCF9EC]">
                <p className="leading-6 whitespace-pre-wrap">{pendingQuestion}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] sm:flex">
                <Bot className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" strokeWidth={1.5} />
                <span>{tr("Searching authorized warehouse stock and company documents...", "আপনার অনুমোদিত মজুদ এবং ডকুমেন্ট খোঁজা হচ্ছে...")}</span>
              </div>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(starterQuestions && starterQuestions.length
            ? starterQuestions.map((s) => s.question)
            : QUICK_CHIPS
          ).map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={asking}
              onClick={() => setQuestion(chip)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-50 cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-end gap-2.5">
          <div className="flex-1">
            <textarea
              required
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={tr(
                "Ask about customers, Dhaka stock, reorder priorities, open POs, or warehouse SOPs...",
                "স্টক, সাপ্লায়ার, ক্রেতা, পারচেজ অর্ডার বা গুদামের নিয়ম সম্পর্কে প্রশ্ন লিখুন..."
              )}
              className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="mt-1 flex items-center justify-between px-1 text-[11px] text-[var(--ink-muted)]">
              <span>{tr("Enter to send · Shift+Enter for new line", "পাঠাতে Enter চাপুন · নতুন লাইনে Shift+Enter")}</span>
              {warehouseId && (
                <span className="font-mono text-[var(--accent)]">{tr("Filtered to selected warehouse", "নির্বাচিত গুদামের ডাটা ফিল্টার চালু")}</span>
              )}
            </div>
          </div>

          <PhysicsButton type="submit" disabled={asking || !question.trim()} className="mb-5">
            <Send className="h-4 w-4" strokeWidth={1.5} />
            {asking ? tx("Sending...") : tx("Ask ZUVVO")}
          </PhysicsButton>
        </form>
      </div>
    </section>
  );
}
