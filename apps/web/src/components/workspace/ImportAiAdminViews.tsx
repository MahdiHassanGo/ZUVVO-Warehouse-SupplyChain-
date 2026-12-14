"use client";

import React, { useState } from "react";
import { AlertTriangle, BookOpen, Check, Database, Download, FileSpreadsheet, RotateCcw, Sparkles, Trash2, Upload } from "lucide-react";

import { apiFetch, downloadApiFile } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { AiAssistantChat } from "./AiAssistantChat";
import { SectionGuide } from "./SectionGuide";
import { getIndustryProfile } from "./industryProfiles";
import { useLang } from "./i18n";
export { SettingsSecurityView } from "./GovernanceSettingsView";
import type {
  AIInsights,
  AIUsage,
  AssistantMessageRow,
  AuthMe,
  EmbeddingStatusRow,
  ImportJobRow,
  KnowledgeDocRow,
  ProductRow,
  WarehouseRow,
} from "./types";

export function ExcelImportView({
  me,
  products = [],
  imports,
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  products?: ProductRow[];
  imports: ImportJobRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [selectedJob, setSelectedJob] = useState<ImportJobRow | null>(imports[0] ?? null);
  const [entityOverride, setEntityOverride] = useState<"products" | "suppliers" | "inventory" | "">("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [removingBusy, setRemovingBusy] = useState(false);

  const { lang, tx, tr, num, statusLabel } = useLang();
  const activeJob = imports.find((j) => j.id === selectedJob?.id) || selectedJob || imports[0] || null;
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const isAdmin = Boolean(me?.user.is_root_admin || ["owner", "admin"].includes(me?.user.role || ""));

  async function removeSingleImport(job: ImportJobRow) {
    setRemovingBusy(true);
    try {
      const res = await apiFetch<{
        filename: string;
        was_approved: boolean;
        removed_products: number;
        removed_warehouses: number;
        removed_suppliers: number;
        removed_customers: number;
        reversed_stock_units: number;
        preserved_linked_skus: string[];
      }>(`/api/imports/${job.id}`, { method: "DELETE" });
      setConfirmRemoveId(null);
      if (selectedJob?.id === job.id) {
        setSelectedJob(null);
      }
      await onReload();
      if (res.was_approved) {
        const preserved = res.preserved_linked_skus.length
          ? ` (${res.preserved_linked_skus.length} item(s) kept because Purchase Orders or Dispatches use them)`
          : "";
        onNotify(
          `Removed ${res.filename}: cleared ${res.removed_products} items, ${res.reversed_stock_units} stock units, ${res.removed_warehouses} stores, ${res.removed_suppliers} vendors.${preserved} You can upload an updated file now.`
        );
      } else {
        onNotify(`Removed pending upload ${res.filename}. You can upload an updated Excel/CSV now.`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not remove import");
    } finally {
      setRemovingBusy(false);
    }
  }

  async function resetAllImportedData() {
    setRemovingBusy(true);
    try {
      const res = await apiFetch<{
        removed_jobs: number;
        removed_products: number;
        removed_warehouses: number;
        removed_suppliers: number;
        removed_customers: number;
        reversed_stock_units: number;
        preserved_linked_skus: string[];
      }>("/api/imports/reset-data", { method: "POST" });
      setConfirmResetAll(false);
      setConfirmRemoveId(null);
      setSelectedJob(null);
      await onReload();
      const preserved = res.preserved_linked_skus.length
        ? ` (${res.preserved_linked_skus.length} item(s) preserved due to existing Purchase Orders/Dispatches)`
        : "";
      onNotify(
        `Workspace cleared: removed ${res.removed_jobs} upload(s), ${res.removed_products} items, ${res.removed_warehouses} stores, ${res.removed_suppliers} vendors.${preserved} Upload your updated Excel/CSV below.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setRemovingBusy(false);
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const job = await apiFetch<ImportJobRow>("/api/imports/upload", {
        method: "POST",
        body: form,
      });
      setSelectedJob(job);
      await onReload();
      onNotify(`Analyzed ${job.filename} (${job.column_mapping.detected_language || "en"} headers).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Spreadsheet analysis failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleApprove(job: ImportJobRow) {
    try {
      const targetEntity = entityOverride || job.target_entity;
      const updated = await apiFetch<ImportJobRow>(`/api/imports/${job.id}/approve`, {
        method: "POST",
        body: JSON.stringify({ target_entity: targetEntity }),
      });
      setSelectedJob(updated);
      setEntityOverride("");
      await onReload();
      const s = updated.summary || {};
      const extras = [
        s.auto_warehouses_created ? `${s.auto_warehouses_created} warehouses` : "",
        s.auto_suppliers_created ? `${s.auto_suppliers_created} suppliers` : "",
        s.auto_customers_created ? `${s.auto_customers_created} buyers` : "",
      ].filter(Boolean);
      onNotify(
        `Approved import: ${s.created ?? 0} created, ${s.updated ?? 0} updated${extras.length ? ` (+ auto-created ${extras.join(", ")})` : ""}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Approval failed");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{profile.guides.imports.title}</h1>
          <p className="text-sm text-[var(--ink-secondary)]">{profile.guides.imports.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (imports.length > 0 || products.length > 0) && (
            <button
              type="button"
              onClick={() => setConfirmResetAll((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B4232C]/40 bg-[#B4232C]/8 px-3 py-2 text-xs font-medium text-[#B4232C] hover:border-[#B4232C] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {tx("Clear Current Data & Re-Upload")}
            </button>
          )}
          <PhysicsButton
            variant="ghost"
            onClick={() => downloadApiFile("/api/imports/sample-template", "zuvvo_bangla_english_sample.xlsx")}
          >
            <Download className="h-4 w-4" /> {tx("Sample Bangla/English Excel")}
          </PhysicsButton>
        </div>
      </div>

      {isAdmin && confirmResetAll && (
        <div className="rounded-[14px] border border-[#B4232C]/50 bg-[#B4232C]/8 p-4 text-xs space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B4232C]" />
            <div>
              <div className="font-semibold text-[var(--ink)]">{tx("Remove all current uploaded Excel/CSV files & imported data?")}</div>
              <p className="mt-0.5 text-[var(--ink-secondary)]">
                {tx(
                  "This deletes your uploaded spreadsheet files and clears unlinked catalog items, opening stock balances, auto-created warehouses, suppliers, and buyers so you can upload a fresh corrected spreadsheet. Items linked to existing Purchase Orders or Dispatches stay untouched."
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={removingBusy}
              onClick={() => void resetAllImportedData()}
              className="rounded-lg bg-[#B4232C] px-3 py-1.5 font-medium text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {removingBusy ? tr("Clearing...", "মুছে ফেলা হচ্ছে...") : tx("Yes, Clear Data & Start Fresh")}
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetAll(false)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 font-medium cursor-pointer"
            >
              {tx("Cancel")}
            </button>
          </div>
        </div>
      )}

      <SectionGuide profile={profile} section="imports" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files[0]);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-10 text-center hover:border-[var(--accent)]"
      >
        <Upload className="h-6 w-6 text-[var(--accent)]" strokeWidth={1.5} />
        <div className="mt-3 text-sm font-medium">
          {uploading ? tx("Encrypting & analyzing spreadsheet...") : tx("Drop .xlsx or .csv file here, or click to select")}
        </div>
        <div className="mt-1 text-xs text-[var(--ink-muted)]">
          {tx("Supports Bengali headers (এসকেইউ, পণ্যের নাম, পরিমাণ), Bengali numerals (১৫০), and custom columns")}
        </div>
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </label>

      {activeJob && (
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-[var(--accent)]" />
              <div>
                <div className="font-mono text-sm font-medium">{activeJob.filename}</div>
                <div className="text-xs text-[var(--ink-muted)]">
                  Entity: <span className="font-mono">{activeJob.target_entity}</span> · Language:{" "}
                  <span className="font-mono">{activeJob.column_mapping.detected_language || "en"}</span> · Header row:{" "}
                  <span className="font-mono">{activeJob.detected_header_row + 1}</span>
                </div>
              </div>
            </div>
            {activeJob.status === "approved" ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#157F59]/12 px-3 py-1.5 font-mono text-xs font-medium text-[#157F59]">
                  {statusLabel("approved")} · {num(activeJob.summary.created ?? 0)} {tr("items created", "টি পণ্য যুক্ত")}
                  {activeJob.summary.auto_warehouses_created ? ` · ${num(activeJob.summary.auto_warehouses_created)} ${tr("stores", "গুদাম")}` : ""}
                  {activeJob.summary.auto_suppliers_created ? ` · ${num(activeJob.summary.auto_suppliers_created)} ${tr("vendors", "সাপ্লায়ার")}` : ""}
                  {activeJob.summary.auto_customers_created ? ` · ${num(activeJob.summary.auto_customers_created)} ${tr("buyers", "ক্রেতা")}` : ""}
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveId(confirmRemoveId === activeJob.id ? null : activeJob.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B4232C]/40 px-3 py-1.5 text-xs font-medium text-[#B4232C] hover:border-[#B4232C] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {tx("Remove File & Undo Data")}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Import mode"
                  value={entityOverride || activeJob.target_entity}
                  onChange={(e) => setEntityOverride(e.target.value as "products" | "suppliers" | "inventory")}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs"
                >
                  <option value="inventory">{tr("Items + Stock + Stores + Vendors", "পণ্য + স্টক + গুদাম + সাপ্লায়ার")}</option>
                  <option value="products">{tr("Items Catalog (+ Stock if present)", "শুধু পণ্য তালিকা (+ থাকলে স্টক)")}</option>
                  <option value="suppliers">{tr("Suppliers Only Sheet", "শুধু সাপ্লায়ার তালিকা")}</option>
                </select>
                <PhysicsButton variant="secondary" onClick={() => handleApprove(activeJob)}>
                  <Check className="h-4 w-4" /> {tx("Approve & Commit to Database")}
                </PhysicsButton>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveId(confirmRemoveId === activeJob.id ? null : activeJob.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B4232C]/40 px-2.5 py-2 text-xs font-medium text-[#B4232C] hover:border-[#B4232C] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {tx("Discard")}
                  </button>
                )}
              </div>
            )}
          </div>

          {isAdmin && confirmRemoveId === activeJob.id && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B4232C]/45 bg-[#B4232C]/8 p-3 text-xs">
              <span>
                {activeJob.status === "approved"
                  ? tr(
                      `Delete ${activeJob.filename} and roll back its imported items, opening stock, stores, vendors, and buyers? (Items linked to POs/Dispatches stay safe.)`,
                      `${activeJob.filename} মুছে ফেলতে এবং এই ফাইল থেকে যোগ হওয়া পণ্য, স্টক, গুদাম, সাপ্লায়ার ও ক্রেতা ফিরিয়ে নিতে চান?`
                    )
                  : tr(
                      `Discard ${activeJob.filename} from pending uploads so you can upload a corrected spreadsheet?`,
                      `${activeJob.filename} বাতিল করতে চান যাতে ঠিক করা নতুন ফাইল আপলোড করতে পারেন?`
                    )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={removingBusy}
                  onClick={() => void removeSingleImport(activeJob)}
                  className="rounded-lg bg-[#B4232C] px-3 py-1.5 font-medium text-white cursor-pointer disabled:opacity-60"
                >
                  {removingBusy ? tr("Removing...", "মুছে ফেলা হচ্ছে...") : tx("Confirm Remove")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemoveId(null)}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 cursor-pointer"
                >
                  {tx("Cancel")}
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(activeJob.column_mapping.columns || {}).map(([src, dst]) => {
              const sem = activeJob.column_mapping.semantic_candidates?.[src]?.[0];
              const reused = activeJob.column_mapping.approved_reused?.includes(src);
              return (
                <div key={src} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span>Source</span>
                    {reused ? (
                      <span className="rounded bg-[#157F59]/12 px-1.5 py-0.5 font-mono text-[10px] text-[#157F59]">
                        Approved Dict
                      </span>
                    ) : sem ? (
                      <span className="font-mono text-[10px] text-[var(--accent)]">
                        AI Match {(sem.similarity * 100).toFixed(0)}%
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 font-medium">{src}</div>
                  <div className="mt-1.5 font-mono text-[var(--accent)]">→ {dst}</div>
                </div>
              );
            })}
          </div>

          {activeJob.quality_issues.length > 0 && (
            <div className="rounded-xl border border-[#B4690E]/30 bg-[#B4690E]/8 p-4 text-xs">
              <div className="font-medium text-[#B4690E]">Data quality notes ({activeJob.quality_issues.length})</div>
              <ul className="mt-2 space-y-1">
                {activeJob.quality_issues.slice(0, 5).map((q, idx) => (
                  <li key={idx}>Row {q.row}: {q.issue}</li>
                ))}
              </ul>
            </div>
          )}

          {activeJob.preview_rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--ink-secondary)]">
                    {Object.keys(activeJob.preview_rows[0]).map((col) => (
                      <th key={col} className="px-3 py-2 font-medium">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeJob.preview_rows.slice(0, 6).map((row, idx) => (
                    <tr key={idx} className="border-b border-[var(--border)] last:border-0">
                      {Object.values(row).map((val, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 font-mono">{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {imports.length > 0 && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-medium">{tx("Uploaded Spreadsheet History")} ({num(imports.length)})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {imports.map((j) => (
              <div
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => setSelectedJob(j)}
                  className="flex flex-1 items-center justify-between gap-3 text-left hover:text-[var(--accent)] cursor-pointer"
                >
                  <span className="font-mono font-medium">{j.filename}</span>
                  <span className="font-mono uppercase text-[var(--ink-muted)]">
                    {statusLabel(j.status)} · {num(j.summary?.total_rows ?? 0)} {tr("rows", "সারি")}
                  </span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJob(j);
                      setConfirmRemoveId(j.id);
                    }}
                    aria-label={`Remove ${j.filename}`}
                    className="rounded p-1 text-[var(--ink-muted)] hover:text-[#B4232C] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function AiInsightsView({
  me,
  products = [],
  insights,
  usage,
  knowledgeDocs,
  assistantHistory,
  embeddingStatus,
  warehouses = [],
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  products?: ProductRow[];
  insights: AIInsights | null;
  usage: AIUsage | null;
  knowledgeDocs: KnowledgeDocRow[];
  assistantHistory: AssistantMessageRow[];
  embeddingStatus: EmbeddingStatusRow | null;
  warehouses?: WarehouseRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const { lang, tx, tr, num, industryLabel, statusLabel } = useLang();
  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState("procedure");
  const [docContent, setDocContent] = useState("");
  const [syncing, setSyncing] = useState(false);
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const companyProfile = insights?.company_profile;

  async function uploadKnowledge(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/v1/ai/knowledge/upload", {
        method: "POST",
        body: JSON.stringify({ title: docTitle, doc_type: docType, content: docContent }),
      });
      setDocTitle("");
      setDocContent("");
      await onReload();
      onNotify("Knowledge document saved and indexed.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to upload document");
    }
  }

  async function removeKnowledge(id: string) {
    await apiFetch(`/api/v1/ai/knowledge/${id}`, { method: "DELETE" });
    await onReload();
    onNotify("Document and vector chunks removed.");
  }

  async function syncVectors() {
    setSyncing(true);
    try {
      const res = await apiFetch<{ generated_count: number; provider_mode: string }>(
        "/api/v1/ai/embeddings/generate",
        {
          method: "POST",
          body: JSON.stringify({
            sync_entities: ["canonical_field", "company_dictionary", "approved_mapping", "product", "supplier"],
          }),
        }
      );
      await onReload();
      onNotify(`Synced ${res.generated_count} smart search record(s).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Embedding sync failed");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{profile.guides.ai.title}</h1>
          <p className="text-sm text-[var(--ink-secondary)]">{profile.guides.ai.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <PhysicsButton variant="ghost" onClick={syncVectors} disabled={syncing}>
            <Database className="h-4 w-4 text-[var(--accent)]" /> {syncing ? tr("Indexing...", "ইনডেক্স হচ্ছে...") : tx("Sync Vector Search Index")}
          </PhysicsButton>
          <PhysicsButton variant="ghost" onClick={onReload}>
            <Sparkles className="h-4 w-4 text-[var(--accent)]" /> {tx("Refresh")}
          </PhysicsButton>
        </div>
      </div>

      <SectionGuide profile={profile} section="ai" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      {companyProfile && (
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-medium">{tx("How AI Understands Your Company & Uploaded Data")}</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                {tr("Detected Sector", "সনাক্তকৃত ব্যবসার ধরন")}: <strong className="text-[var(--ink)]">{industryLabel(companyProfile.inferred_sector)}</strong>
                {companyProfile.top_categories?.length > 0 && ` · ${tr("Categories", "ক্যাটাগরি")}: ${companyProfile.top_categories.map((c) => `${c.category} (${num(c.count)})`).join(", ")}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="rounded bg-[var(--surface-tint)] px-2 py-1">{num(companyProfile.counts.products)} {tr("items", "পণ্য")}</span>
              <span className="rounded bg-[var(--surface-tint)] px-2 py-1">{num(companyProfile.counts.warehouses)} {tr("stores", "গুদাম")}</span>
              <span className="rounded bg-[var(--surface-tint)] px-2 py-1">{num(companyProfile.counts.suppliers)} {tr("vendors", "ভেন্ডর")}</span>
              <span className="rounded bg-[var(--surface-tint)] px-2 py-1">{num(companyProfile.counts.customers)} {tr("buyers", "ক্রেতা")}</span>
            </div>
          </div>

          {companyProfile.attribute_keys?.length > 0 && (
            <div className="text-xs text-[var(--ink-secondary)]">
              <span className="font-medium text-[var(--ink)]">Detected Spreadsheet Fields: </span>
              {companyProfile.attribute_keys.map((k) => k.replace(/_/g, " ")).join(" · ")}
            </div>
          )}

          {companyProfile.operational_needs?.length > 0 && (
            <ul className="space-y-1 text-xs text-[var(--ink-secondary)]">
              {companyProfile.operational_needs.map((need) => (
                <li key={need}>• {need}</li>
              ))}
            </ul>
          )}

          {companyProfile.workflow_readiness?.missing_steps?.length > 0 && (
            <div className="rounded-lg border border-[#B4690E]/35 bg-[#B4690E]/8 px-3 py-2 text-xs text-[#B4690E]">
              <strong>Setup needed for full automation:</strong> {companyProfile.workflow_readiness.missing_steps.join(" ")}
            </div>
          )}
        </div>
      )}

      {/* Natural-Language Hybrid RAG Business Assistant */}
      <AiAssistantChat
        assistantHistory={assistantHistory}
        embeddingStatus={embeddingStatus}
        warehouses={warehouses}
        starterQuestions={profile.aiStarterQuestions}
        sectorLabel={profile.badgeLabel}
        onReload={onReload}
        onNotify={onNotify}
      />

      {/* Company Knowledge Base */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-base font-medium">{tx("Company Knowledge Base (SOPs, Policies & Manuals)")}</h2>
        </div>

        <form onSubmit={uploadKnowledge} className="grid gap-3 sm:grid-cols-4">
          <input
            required
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder={tr("Document title (e.g. Receiving SOP)", "নথির শিরোনাম (যেমন: মাল গ্রহণের নিয়ম)")}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm sm:col-span-2"
          />
          <select value={docType} onChange={(e) => setDocType(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
            <option value="procedure">{tr("procedure", "কার্যপ্রণালী (SOP)")}</option>
            <option value="policy">{tr("policy", "নীতিমালা (Policy)")}</option>
            <option value="manual">{tr("manual", "ব্যবহারবিধি (Manual)")}</option>
            <option value="supplier_doc">{tr("supplier_doc", "সাপ্লায়ার নথি")}</option>
          </select>
          <PhysicsButton type="submit">{tx("Index Document")}</PhysicsButton>
          <textarea
            required
            rows={3}
            value={docContent}
            onChange={(e) => setDocContent(e.target.value)}
            placeholder={tr(
              "Paste warehouse receiving procedure, discrepancy investigation rules, or supplier guidelines...",
              "গুদামে মালামাল গ্রহণ, কোয়ালিটি যাচাই বা সাপ্লায়ার সংক্রান্ত নিয়ম এখানে লিখুন..."
            )}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm sm:col-span-4"
          />
        </form>

        {knowledgeDocs.length > 0 && (
          <div className="divide-y divide-[var(--border)] text-xs">
            {knowledgeDocs.map((doc) => (
              <div key={doc.id} className="flex items-start justify-between gap-4 py-2.5">
                <div>
                  <div className="font-medium text-sm">{doc.title} <span className="font-mono text-[11px] text-[var(--accent)]">({doc.doc_type})</span></div>
                  <p className="mt-0.5 text-[var(--ink-muted)]">{doc.content_preview}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeKnowledge(doc.id)}
                  aria-label={`Delete ${doc.title}`}
                  className="p-1 text-[var(--ink-muted)] hover:text-[#B4232C] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {usage && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{tx("Tenant AI Onboarding Budget")}</span>
            <span className="font-mono tabular-nums">
              ${num(usage.spent_usd.toFixed(4))} / ${num(usage.cap_usd.toFixed(2))} USD
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-tint)]">
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${Math.min(100, (usage.spent_usd / Math.max(0.01, usage.cap_usd)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {insights && (
        <div className="space-y-5">
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium">{insights.summary}</h2>
              <span className="rounded bg-[var(--surface-tint)] px-2 py-0.5 font-mono text-xs">{insights.provider_mode}</span>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">{insights.mvp_note}</p>
            <ul className="mt-4 space-y-1.5 text-sm">
              {insights.optimization_actions.map((act) => (
                <li key={act}>• {act}</li>
              ))}
            </ul>
          </div>

          <div className="overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-xs text-[var(--ink-secondary)]">
                  <th className="px-4 py-3 font-medium">{tx("Item Code (SKU)")}</th>
                  <th className="px-4 py-3 font-medium">{tx("Product Name")}</th>
                  <th className="px-4 py-3 text-right font-medium">{tx("Current")}</th>
                  <th className="px-4 py-3 text-right font-medium">{tx("Reorder Pt")}</th>
                  <th className="px-4 py-3 text-right font-medium">{tx("Suggested Order")}</th>
                  <th className="px-4 py-3 font-medium">{tx("Urgency")}</th>
                </tr>
              </thead>
              <tbody>
                {insights.reorder_recommendations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                      {tx("All active SKUs are above reorder thresholds.")}
                    </td>
                  </tr>
                ) : (
                  insights.reorder_recommendations.map((r) => (
                    <tr key={r.sku} className="border-b border-[var(--border)] last:border-0">
                      <td className="px-4 py-3 font-mono text-xs">{r.sku}</td>
                      <td className="px-4 py-3 font-medium">{r.product_name}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{num(r.current_stock)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{num(r.reorder_point)}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-[var(--accent)]">
                        +{num(r.suggested_order_qty)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs uppercase">{statusLabel(r.urgency)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
