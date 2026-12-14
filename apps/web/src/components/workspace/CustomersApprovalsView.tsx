"use client";

import React, { useState } from "react";
import { Check, Clock, Lock, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { SectionGuide } from "./SectionGuide";
import { getIndustryProfile } from "./industryProfiles";
import { useLang } from "./i18n";
import type { ApprovalRequestRow, AuthMe, CustomerRow, ProductRow } from "./types";

export function CustomersApprovalsView({
  me,
  products = [],
  customers,
  approvals,
  onReload,
  onNotify,
  onNavigate,
}: {
  me: AuthMe;
  products?: ProductRow[];
  customers: CustomerRow[];
  approvals: ApprovalRequestRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const { lang, tx, tr, num, statusLabel } = useLang();
  const profile = getIndustryProfile(me.tenant.industry, products, lang);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editReason, setEditReason] = useState("");
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const corporate = Boolean(me.tenant.corporate_mode);
  const rank = me.user.hierarchy_rank ?? 20;
  const isRoot = Boolean(me.user.is_root_admin);
  const canDeleteCustomer = isRoot || (!corporate && ["owner", "admin", "manager"].includes(me.user.role)) || (corporate && rank >= 60);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.code.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.toLowerCase().includes(query.toLowerCase())
  );

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/customers", {
        method: "POST",
        body: JSON.stringify({ code: code || null, name, email, phone, address }),
      });
      setCode("");
      setName("");
      setEmail("");
      setPhone("");
      setAddress("");
      await onReload();
      onNotify("Customer added.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create customer");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(c: CustomerRow) {
    setEditing(c);
    setEditEmail(c.email);
    setEditPhone(c.phone);
    setEditAddress(c.address);
    setEditReason("");
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    try {
      const res = await apiFetch<{ pending_approval?: boolean; message?: string }>(
        `/api/customers/${editing.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            email: editEmail,
            phone: editPhone,
            address: editAddress,
            reason: editReason,
          }),
        }
      );
      setEditing(null);
      await onReload();
      onNotify(
        res.pending_approval
          ? res.message || "Edit sent to senior/manager for approval."
          : "Customer updated."
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Customer update blocked");
    }
  }

  async function deleteCustomer(c: CustomerRow) {
    try {
      await apiFetch(`/api/customers/${c.id}`, { method: "DELETE" });
      await onReload();
      onNotify("Customer deleted.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete not allowed");
    }
  }

  async function decideApproval(id: string, decision: "approve" | "reject") {
    try {
      await apiFetch(`/api/approvals/${id}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision, review_note: reviewNotes[id] || "" }),
      });
      await onReload();
      onNotify(decision === "approve" ? "Edit approved and applied." : "Edit request rejected.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Decision failed");
    }
  }

  const pendingApprovals = approvals.filter((a) => a.status === "pending");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{profile.guides.customers.title}</h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            {corporate
              ? tr(
                  "Corporate Mode active: staff members can add entries and edit their own records with senior approval; deletions are restricted.",
                  "কর্পোরেট মোড চালু: সাধারণ কর্মীরা নতুন ক্রেতা বা অর্ডার যোগ করতে পারবেন এবং নিজের ডাটা এডিট করলে তা সিনিয়রের অনুমোদনের জন্য যাবে; মুছে ফেলা বন্ধ থাকবে।"
                )
              : profile.guides.customers.subtitle}
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(`Search ${profile.terms.customerSingular.toLowerCase()} or code`, `${profile.terms.customerSingular} বা কোড দিয়ে খুঁজুন`)}
            className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <SectionGuide profile={profile} section="customers" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      {/* Add customer */}
      <form
        onSubmit={createCustomer}
        className="grid gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Code (Optional)")}</label>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="BUYER-01" className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tr(`${profile.terms.customerSingular} Name`, `${profile.terms.customerSingular}-এর নাম`)}</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={profile.examples.customerName} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Phone")}</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880..." className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Delivery Address")}</label>
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={profile.examples.destination} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <PhysicsButton type="submit" disabled={saving}>
          <Plus className="h-4 w-4" strokeWidth={1.5} /> {tr(`Add ${profile.terms.customerSingular}`, `${profile.terms.customerSingular} যোগ করুন`)}
        </PhysicsButton>
      </form>

      {/* Edit drawer */}
      {editing && (
        <form
          onSubmit={submitEdit}
          className="rounded-[14px] border border-[var(--accent)] bg-[var(--surface)] p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {tr(`Edit Customer: ${editing.name} (${editing.code})`, `তথ্য পরিবর্তন: ${editing.name} (${editing.code})`)}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer">
              {tx("Cancel")}
            </button>
          </div>
          {corporate && rank < 40 && !isRoot && (
            <p className="text-xs text-[var(--accent)]">
              {tr(
                "In Corporate Mode, saving changes to your own customer queues a pending edit request for your senior or manager.",
                "কর্পোরেট মোডে আপনার পরিবর্তনের অনুরোধটি সিনিয়র বা ম্যানেজারের অনুমোদনের জন্য অপেক্ষমাণ থাকবে।"
              )}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-4">
            <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder={tx("Email")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder={tx("Phone")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder={tx("Delivery Address")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder={tr("Reason for change", "পরিবর্তনের কারণ")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
          </div>
          <PhysicsButton type="submit">
            {corporate && rank < 40 && !isRoot ? tx("Submit for Senior Approval") : tx("Save Changes")}
          </PhysicsButton>
        </form>
      )}

      {/* Customers Table */}
      <div className="overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-xs text-[var(--ink-secondary)]">
              <th className="px-4 py-3 font-medium">{tr("Code", "কোড")}</th>
              <th className="px-4 py-3 font-medium">{profile.terms.customerSingular}</th>
              <th className="px-4 py-3 font-medium">{tr("Phone & Address", "ফোন ও ঠিকানা")}</th>
              <th className="px-4 py-3 font-medium">{tr("Owner", "যোগকারী")}</th>
              <th className="px-4 py-3 font-medium">{tx("Status")}</th>
              <th className="px-4 py-3 text-right font-medium">{tr("Actions", "অ্যাকশন")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                  {tx("No customers added yet.")}
                </td>
              </tr>
            ) : (
              filtered.map((c) => {
                const isOwn = c.created_by === me.user.id;
                const canEditRow = isRoot || !corporate || isOwn || rank >= 40;
                return (
                  <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-4 py-3 font-mono text-xs">{c.code}</td>
                    <td className="px-4 py-3 font-medium">
                      <div>{c.name}</div>
                      {c.email && <div className="text-xs text-[var(--ink-muted)]">{c.email}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                      <div>{c.phone || "—"}</div>
                      <div className="text-[var(--ink-muted)]">{c.address || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                        <Users className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
                        {isOwn ? `${c.created_by_name} ${tr("(You)", "(আপনি)")}` : c.created_by_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {c.approval_status === "pending_edit" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#B4690E]/12 px-2 py-0.5 font-mono text-[11px] text-[#B4690E]">
                          <Clock className="h-3 w-3" /> {statusLabel("pending_edit")}
                        </span>
                      ) : (
                        <span className="rounded-md bg-[#157F59]/12 px-2 py-0.5 font-mono text-[11px] text-[#157F59]">
                          {statusLabel("approved")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {canEditRow ? (
                          <button
                            type="button"
                            onClick={() => startEdit(c)}
                            aria-label={`Edit ${c.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-xs hover:border-[var(--accent)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} /> {tx("Edit")}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]" title={tr("Employees cannot edit another user's customer in Corporate Mode", "কর্পোরেট মোডে অন্যের ক্রেতা এডিট করা যাবে না")}>
                            <Lock className="h-3 w-3" /> {tx("Read-only")}
                          </span>
                        )}
                        {canDeleteCustomer && (
                          <button
                            type="button"
                            onClick={() => deleteCustomer(c)}
                            aria-label={`Delete ${c.name}`}
                            className="p-1 text-[var(--ink-muted)] hover:text-[#B4232C] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Maker-Checker Approval Queue */}
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-medium">{tr("Senior & Manager Approval Queue", "সিনিয়র ও ম্যানেজার অনুমোদন তালিকা")}</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {tr(
                "Pending edits submitted by employees on customers, dispatch orders, or purchase orders",
                "কর্মীদের পাঠানো ক্রেতা, ডিসপ্যাচ বা পারচেজ অর্ডার পরিবর্তনের অপেক্ষমাণ অনুরোধ"
              )}
            </p>
          </div>
          <span className="rounded-md bg-[var(--surface-tint)] px-2.5 py-1 font-mono text-xs">
            {tr(`${pendingApprovals.length} pending`, `${num(pendingApprovals.length)}টি অপেক্ষমাণ`)}
          </span>
        </div>

        {approvals.length === 0 ? (
          <p className="text-xs text-[var(--ink-muted)]">{tr("No pending or recent edit approval requests.", "কোনো অপেক্ষমাণ এডিট অনুমোদনের অনুরোধ নেই।")}</p>
        ) : (
          <div className="space-y-3">
            {approvals.map((req) => (
              <div key={req.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono uppercase text-[var(--accent)]">{req.resource_type.replace("_", " ")}</span>
                    <span className="mx-2 text-[var(--ink-muted)]">·</span>
                    <span className="font-medium text-sm text-[var(--ink)]">{req.requester_name}</span>
                    {req.requester_department && (
                      <span className="ml-1.5 text-[var(--ink-muted)]">({req.requester_department})</span>
                    )}
                  </div>
                  <span className="rounded bg-[var(--surface-tint)] px-2 py-0.5 font-mono uppercase text-[11px]">
                    {statusLabel(req.status)}
                  </span>
                </div>

                {req.reason && <p className="text-[var(--ink-secondary)]">{tr("Reason", "কারণ")}: {req.reason}</p>}

                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(req.proposed_changes).map(([field, nextVal]) => (
                    <div key={field} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                      <div className="font-mono text-[10px] text-[var(--ink-muted)]">{field}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="text-[var(--ink-muted)] line-through">
                          {String(req.current_snapshot[field] ?? "—")}
                        </span>
                        <span className="text-[var(--accent)]">→</span>
                        <span className="font-medium text-[var(--ink)]">{String(nextVal ?? "")}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {req.can_decide && req.status === "pending" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      value={reviewNotes[req.id] || ""}
                      onChange={(e) => setReviewNotes({ ...reviewNotes, [req.id]: e.target.value })}
                      placeholder={tr("Review note (optional)", "মন্তব্য লিখুন (ঐচ্ছিক)")}
                      className="flex-1 min-w-48 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs"
                    />
                    <PhysicsButton onClick={() => decideApproval(req.id, "approve")} className="px-3 py-1.5 text-xs">
                      <Check className="h-3.5 w-3.5" /> {tx("Approve")}
                    </PhysicsButton>
                    <PhysicsButton
                      variant="ghost"
                      onClick={() => decideApproval(req.id, "reject")}
                      className="px-3 py-1.5 text-xs text-[#B4232C] border-[#B4232C]/30"
                    >
                      <X className="h-3.5 w-3.5" /> {tx("Reject")}
                    </PhysicsButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
