"use client";

import React, { useState } from "react";
import { Building2, Clock, Lock, Phone, ShieldAlert, ShieldCheck, Sliders, Users } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { INDUSTRY_OPTIONS, ROLE_LABELS } from "./labels";
import { useLang } from "./i18n";
import type { AuditLogRow, AuthMe, PermissionsCatalog, SupportAccessRow, TeamUserRow } from "./types";

const MODULE_LABELS: Array<{ id: string; label: string }> = [
  { id: "warehouses", label: "Warehouses & Storage Bays" },
  { id: "suppliers", label: "Suppliers & Vendors" },
  { id: "procurement", label: "Purchase Orders" },
  { id: "receiving", label: "Goods Receiving" },
  { id: "inventory", label: "Inventory Management" },
  { id: "transfers", label: "Stock Transfers" },
  { id: "dispatch", label: "Dispatch & Delivery Memos" },
  { id: "reporting", label: "Inventory Reports & Exports" },
  { id: "ai_import", label: "Excel & CSV Upload (AI)" },
  { id: "ai_insights", label: "AI Assistant & Insights" },
];

const TOGGLE_PERMS: Array<{ id: string; label: string }> = [
  { id: "customers:write", label: "Add/Edit Own Customers" },
  { id: "customers:edit_any", label: "Edit Any Customer" },
  { id: "customers:delete", label: "Delete Customers" },
  { id: "orders:write", label: "Create/Edit Own Orders" },
  { id: "orders:edit_any", label: "Edit Any Order" },
  { id: "orders:delete", label: "Delete Orders" },
  { id: "approvals:decide", label: "Approve Pending Edits" },
  { id: "inventory:write", label: "Adjust Stock & Transfers" },
  { id: "catalog:write", label: "Create SKUs & Warehouses" },
  { id: "imports:approve", label: "Approve Excel Imports" },
  { id: "users:write", label: "Manage Team Members" },
  { id: "reports:read", label: "View & Export Reports" },
];

export function SettingsSecurityView({
  me,
  users,
  audits,
  supportRequests = [],
  catalog,
  onReload,
  onNotify,
}: {
  me: AuthMe;
  users: TeamUserRow[];
  audits: AuditLogRow[];
  supportRequests?: SupportAccessRow[];
  catalog?: PermissionsCatalog | null;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const { tx, tr, num, industryLabel, roleLabel, hierarchyLabel, statusLabel } = useLang();
  const [modules, setModules] = useState<string[]>(me.tenant.enabled_modules);
  const [companyName, setCompanyName] = useState(me.tenant.name);
  const [industry, setIndustry] = useState(me.tenant.industry);
  const [myFullName, setMyFullName] = useState(me.user.full_name);
  const [myPhone, setMyPhone] = useState(me.user.phone || "");
  const [confirmCorp, setConfirmCorp] = useState(false);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [department, setDepartment] = useState("Operations");
  const [managerId, setManagerId] = useState("");
  const [showCustomPerms, setShowCustomPerms] = useState(false);
  const [allowPerms, setAllowPerms] = useState<string[]>([]);
  const [denyPerms, setDenyPerms] = useState<string[]>([]);

  const [editingUser, setEditingUser] = useState<TeamUserRow | null>(null);
  const [editRole, setEditRole] = useState("employee");
  const [editDept, setEditDept] = useState("Operations");
  const [editPhone, setEditPhone] = useState("");
  const [editManagerId, setEditManagerId] = useState("");
  const [editAllow, setEditAllow] = useState<string[]>([]);
  const [editDeny, setEditDeny] = useState<string[]>([]);

  const [mfaSecret, setMfaSecret] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  const isRoot = Boolean(me.user.is_root_admin);
  const isCorporate = Boolean(me.tenant.corporate_mode);
  const departments = catalog?.departments || ["Executive", "HR", "IT", "Operations", "Warehouse", "Sales & Orders"];
  const industryChoices = Array.from(new Set([...(catalog?.industries || INDUSTRY_OPTIONS), me.tenant.industry]));
  const seniors = users.filter((u) => (u.hierarchy_rank ?? 20) >= 40);

  async function saveMyProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: myFullName, phone: myPhone }),
      });
      await onReload();
      onNotify("Your contact phone and display name updated for future printed memos.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not update your profile");
    }
  }

  async function saveCompanyProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/tenant/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: companyName, industry }),
      });
      await onReload();
      onNotify("Company name and warehouse business type updated.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Only administrators can change company settings");
    }
  }

  function togglePermList(perm: string, list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, other: string[], setOther: React.Dispatch<React.SetStateAction<string[]>>) {
    if (list.includes(perm)) {
      setList(list.filter((p) => p !== perm));
    } else {
      setList([...list, perm]);
      if (other.includes(perm)) setOther(other.filter((p) => p !== perm));
    }
  }

  async function saveModules() {
    try {
      await apiFetch("/api/tenant/features", {
        method: "PATCH",
        body: JSON.stringify({ enabled_modules: modules }),
      });
      await onReload();
      onNotify("Enabled company modules updated.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function enableCorporateMode() {
    try {
      await apiFetch("/api/tenant/corporate-mode", {
        method: "POST",
        body: JSON.stringify({ enabled: true, note: "Activated from workspace governance panel" }),
      });
      setConfirmCorp(false);
      await onReload();
      onNotify("Corporate Governance Mode enabled.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to enable Corporate Mode");
    }
  }

  async function decideSupport(id: string, decision: "approve" | "deny") {
    try {
      await apiFetch(`/api/support-access/${id}/decide`, {
        method: "POST",
        body: JSON.stringify({ decision }),
      });
      await onReload();
      onNotify(decision === "approve" ? "30-minute zero-data support access granted." : "Support request denied.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to respond to support request");
    }
  }

  async function revokeSupport(id: string) {
    try {
      await apiFetch(`/api/support-access/${id}/revoke`, { method: "POST" });
      await onReload();
      onNotify("Superadmin support access revoked.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to revoke");
    }
  }

  async function inviteUser(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/users", {
        method: "POST",
        body: JSON.stringify({
          email,
          full_name: fullName,
          phone,
          password,
          role,
          department,
          manager_id: managerId || null,
          custom_permissions: allowPerms.length || denyPerms.length ? { allow: allowPerms, deny: denyPerms } : null,
        }),
      });
      setEmail("");
      setFullName("");
      setPhone("");
      setPassword("");
      setAllowPerms([]);
      setDenyPerms([]);
      setShowCustomPerms(false);
      await onReload();
      onNotify("Team member added with assigned hierarchy & permissions.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to add user");
    }
  }

  function openEditUser(u: TeamUserRow) {
    setEditingUser(u);
    setEditRole(u.role);
    setEditDept(u.department || "Operations");
    setEditPhone(u.phone || "");
    setEditManagerId(u.manager_id || "");
    setEditAllow(u.custom_permissions?.allow || []);
    setEditDeny(u.custom_permissions?.deny || []);
  }

  async function saveEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await apiFetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          role: editingUser.is_root_admin ? undefined : editRole,
          department: editDept,
          phone: editPhone,
          manager_id: editManagerId || null,
          clear_manager: !editManagerId,
          custom_permissions: { allow: editAllow, deny: editDeny },
        }),
      });
      setEditingUser(null);
      await onReload();
      onNotify("User hierarchy and permissions updated.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update user");
    }
  }

  async function startMfa() {
    const res = await apiFetch<{ secret: string; otpauth_uri: string }>("/api/auth/mfa/setup", { method: "POST" });
    setMfaSecret(res);
  }

  async function verifyMfa(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/auth/mfa/enable", {
        method: "POST",
        body: JSON.stringify({ code: mfaCode }),
      });
      setMfaSecret(null);
      setMfaCode("");
      await onReload();
      onNotify("TOTP MFA enabled.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Invalid MFA code");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{tx("Company Settings, Team Access & Security")}</h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          {tr(
            "Update your contact phone for printed memos, fix your warehouse business type, manage employee permissions, and control security",
            "মেমোর জন্য আপনার ফোন নম্বর, ব্যবসার ধরন, কর্মীদের কাজের অনুমতি এবং নিরাপত্তাব্যবস্থা পরিচালনা করুন"
          )}
        </p>
      </div>

      {/* Personal contact profile & Company business type */}
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={saveMyProfile} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
            <h2 className="text-sm font-semibold">{tx("My Contact Profile (Printed Memo Stamp)")}</h2>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            {tr(
              "Your name and phone number appear automatically on every purchase or dispatch memo you issue.",
              "আপনার নাম ও ফোন নম্বর আপনার তৈরি করা প্রতিটি পারচেজ বা ডিসপ্যাচ মেমোতে অটোমেটিক ছাপা হবে।"
            )}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[var(--ink-secondary)]">{tx("Your Full Name")}</label>
              <input required value={myFullName} onChange={(e) => setMyFullName(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[var(--ink-secondary)]">{tx("Your Phone Number")}</label>
              <input value={myPhone} onChange={(e) => setMyPhone(e.target.value)} placeholder="+8801711-000000" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
          </div>
          <PhysicsButton type="submit">{tx("Save My Contact Details")}</PhysicsButton>
        </form>

        <form onSubmit={saveCompanyProfile} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
            <h2 className="text-sm font-semibold">{tx("Company Name & Business Type")}</h2>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            {tr(
              "Selected the wrong industry or business type at signup? Change it anytime here (updates all memos and reports).",
              "রেজিস্ট্রেশনের সময় ভুল ব্যবসার ধরন দিয়ে থাকলে এখান থেকে যেকোনো সময় পরিবর্তন করতে পারবেন।"
            )}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[var(--ink-secondary)]">{tx("Company / Logistics Name")}</label>
              <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[var(--ink-secondary)]">{tx("Warehouse / Industry Type")}</label>
              <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {industryChoices.map((ind) => (
                  <option key={ind} value={ind}>{industryLabel(ind)}</option>
                ))}
              </select>
            </div>
          </div>
          <PhysicsButton type="submit">{tx("Save Company Profile")}</PhysicsButton>
        </form>
      </div>

      {/* Corporate Mode Activation & Lock */}
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 h-5 w-5 text-[var(--accent)]" strokeWidth={1.5} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">{tx("Corporate Governance Mode")}</h2>
                <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] ${isCorporate ? "bg-[#00105B] text-[#FCF9EC]" : "bg-[var(--surface-tint)] text-[var(--ink-secondary)]"}`}>
                  {isCorporate
                    ? tr("CORPORATE ACTIVE · PREVIEW FREE", "কর্পোরেট মোড চালু · ফ্রি প্রিভিউ")
                    : tr("STANDARD MODE · FREE MVP", "সাধারণ মোড · ফ্রি")}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {isCorporate
                  ? tr(
                      "Enforces hierarchy approvals: employees cannot delete orders/customers or edit others' records, and edits to their own records require senior approval. Future monthly billing will apply after MVP preview.",
                      "কঠোর অনুমোদন নিয়ম চালু: সাধারণ কর্মীরা অর্ডার/ক্রেতা মুছতে বা অন্যের ডাটা এডিট করতে পারবেন না, এবং নিজের ডাটা এডিট করলে সিনিয়রের অনুমোদন লাগবে।"
                    )
                  : tr(
                      "Activate Corporate Mode to enforce strict hierarchy (HR/IT/Senior/Employee), customer & order delete-locks, and maker-checker edit approvals.",
                      "কর্পোরেট মোড চালু করলে পদবি অনুযায়ী কাজের সীমা, ডিলিট-লক এবং এডিট অনুমোদন ব্যবস্থা সক্রিয় হবে।"
                    )}
              </p>
            </div>
          </div>

          {isCorporate ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-tint)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
              {tr("Locked · ZUVVO Super Admin required to revert", "লক করা · বন্ধ করতে ZUVVO সুপার অ্যাডমিন প্রয়োজন")}
            </div>
          ) : isRoot ? (
            !confirmCorp ? (
              <PhysicsButton onClick={() => setConfirmCorp(true)}>
                {tx("Enable Corporate Mode")}
              </PhysicsButton>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <PhysicsButton onClick={enableCorporateMode} className="bg-[#B4232C] border-[#B4232C]">
                  {tr("Confirm Lock & Enable", "লক করে চালু নিশ্চিত করুন")}
                </PhysicsButton>
                <PhysicsButton variant="ghost" onClick={() => setConfirmCorp(false)}>
                  {tx("Cancel")}
                </PhysicsButton>
              </div>
            )
          ) : (
            <span className="text-xs text-[var(--ink-muted)]">{tr("Only the founding Root Admin can enable Corporate Mode", "শুধুমাত্র মূল অ্যাকাউন্ট মালিক এটি চালু করতে পারবেন")}</span>
          )}
        </div>
        {confirmCorp && !isCorporate && (
          <p className="rounded-lg border border-[#B4690E]/35 bg-[#B4690E]/10 px-3 py-2 text-xs text-[#B4690E]">
            {tr(
              "Warning: Once enabled, Corporate Mode cannot be turned off by your company account. If clicked by mistake, ZUVVO Super Admin support with your 30-min approval is required to revert.",
              "সতর্কতা: একবার কর্পোরেট মোড চালু করলে কোম্পানির অ্যাকাউন্ট থেকে তা বন্ধ করা যাবে না; ভুলবশত চালু হলে ZUVVO সুপার অ্যাডমিনকে ৩০ মিনিটের অনুমতি দিয়ে বন্ধ করাতে হবে।"
            )}
          </p>
        )}
      </div>

      {/* Superadmin 30-Min Support Consent History */}
      {supportRequests.length > 0 && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
            <h2 className="text-sm font-semibold">{tr("ZUVVO Super Admin 30-Min Support Consent", "ZUVVO সুপার অ্যাডমিন ৩০ মিনিট সাপোর্ট অনুমতি")}</h2>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            {tr(
              "Support access is strictly configuration-only (reverting Corporate Mode, modules, or user access). ZUVVO Super Admin never sees inventory, spreadsheets, customers, or orders.",
              "সাপোর্ট অ্যাক্সেস শুধুমাত্র সেটিংস সহায়তার জন্য; সুপার অ্যাডমিন কখনোই আপনার স্টক, এক্সেল, ক্রেতা বা অর্ডার দেখতে পান না।"
            )}
          </p>
          <div className="space-y-2.5">
            {supportRequests.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
                <div className="space-y-1">
                  <div className="font-medium text-[var(--ink)]">
                    {s.requested_by_email} · <span className="font-mono uppercase text-[var(--accent)]">{statusLabel(s.status)}</span>
                  </div>
                  <div className="text-[var(--ink-secondary)]">{tr("Reason", "কারণ")}: {s.reason}</div>
                  {s.is_active && s.expires_at && (
                    <div className="inline-flex items-center gap-1 font-mono text-[11px] text-[#157F59]">
                      <Clock className="h-3 w-3" /> {tr("Active until", "সক্রিয় থাকবে")} {new Date(s.expires_at).toLocaleTimeString()}
                    </div>
                  )}
                </div>
                {isRoot && s.status === "pending" && (
                  <div className="flex items-center gap-2">
                    <PhysicsButton onClick={() => decideSupport(s.id, "approve")} className="px-3 py-1.5 text-xs">
                      {tx("Allow 30 Mins")}
                    </PhysicsButton>
                    <PhysicsButton variant="ghost" onClick={() => decideSupport(s.id, "deny")} className="px-3 py-1.5 text-xs">
                      {tx("Deny")}
                    </PhysicsButton>
                  </div>
                )}
                {isRoot && s.is_active && (
                  <PhysicsButton variant="ghost" onClick={() => revokeSupport(s.id)} className="px-3 py-1.5 text-xs text-[#B4232C]">
                    {tr("Revoke Access", "অ্যাক্সেস বন্ধ করুন")}
                  </PhysicsButton>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Team Members, Hierarchy & Granular Access */}
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Users className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
            {tx("Team Hierarchy & Per-User Access Control")}
          </h2>
          <button
            type="button"
            onClick={() => setShowCustomPerms((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs hover:border-[var(--accent)] cursor-pointer"
          >
            <Sliders className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
            {showCustomPerms ? tr("Hide Custom Permissions", "অনুমতির তালিকা লুকান") : tr("Set Allow / Deny Permissions", "কর্মীর কাজের অনুমতি সেট করুন")}
          </button>
        </div>

        <form onSubmit={inviteUser} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={tx("Your Full Name")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={tr("Phone (for memos)", "মোবাইল (মেমোর জন্য)")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tr("Work email", "ইমেইল")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={tr("Temporary password", "অস্থায়ী পাসওয়ার্ড")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <select value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
              {departments.map((d) => <option key={d} value={d}>{tr("Dept:", "বিভাগ:")} {d}</option>)}
            </select>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
              {Object.entries(ROLE_LABELS).filter(([k]) => k !== "owner").map(([k]) => (
                <option key={k} value={k}>{roleLabel(k)}</option>
              ))}
            </select>
            <select value={managerId} onChange={(e) => setManagerId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
              <option value="">{tr("Reports to: Automatic", "ম্যানেজার: অটোমেটিক")}</option>
              {seniors.map((s) => (
                <option key={s.id} value={s.id}>{s.full_name} ({roleLabel(s.role)})</option>
              ))}
            </select>
          </div>

          {showCustomPerms && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="text-xs font-medium text-[var(--ink)]">
                {tr("Per-User Granular Overrides (what this member can do & cannot do)", "এই কর্মী কী করতে পারবেন ও কী পারবেন না")}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {TOGGLE_PERMS.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
                    <span>{p.label}</span>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => togglePermList(p.id, allowPerms, setAllowPerms, denyPerms, setDenyPerms)}
                        className={`rounded px-1.5 py-0.5 cursor-pointer ${allowPerms.includes(p.id) ? "bg-[#157F59] text-white" : "border border-[var(--border)]"}`}
                      >
                        {tr("Allow", "দিন")}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePermList(p.id, denyPerms, setDenyPerms, allowPerms, setAllowPerms)}
                        className={`rounded px-1.5 py-0.5 cursor-pointer ${denyPerms.includes(p.id) ? "bg-[#B4232C] text-white" : "border border-[var(--border)]"}`}
                      >
                        {tr("Deny", "বন্ধ")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <PhysicsButton type="submit">{tx("Add Team Member")}</PhysicsButton>
        </form>

        {/* Edit existing member modal/inline card */}
        {editingUser && (
          <form onSubmit={saveEditUser} className="rounded-xl border border-[var(--accent)] bg-[var(--bg)] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">{tr("Configure Access:", "অ্যাক্সেস সেটিংস:")} {editingUser.full_name}</span>
              <button type="button" onClick={() => setEditingUser(null)} className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer">
                {tx("Close")}
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              {!editingUser.is_root_admin && (
                <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                  {Object.entries(ROLE_LABELS).filter(([k]) => k !== "owner").map(([k]) => (
                    <option key={k} value={k}>{roleLabel(k)}</option>
                  ))}
                </select>
              )}
              <select value={editDept} onChange={(e) => setEditDept(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder={tx("Phone")} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm" />
              <select value={editManagerId} onChange={(e) => setEditManagerId(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                <option value="">{tr("No specific manager assigned", "নির্দিষ্ট ম্যানেজার নেই")}</option>
                {seniors.filter((s) => s.id !== editingUser.id).map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name} ({roleLabel(s.role)})</option>
                ))}
              </select>
            </div>
            {!editingUser.is_root_admin && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {TOGGLE_PERMS.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
                    <span>{p.label}</span>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => togglePermList(p.id, editAllow, setEditAllow, editDeny, setEditDeny)}
                        className={`rounded px-1.5 py-0.5 cursor-pointer ${editAllow.includes(p.id) ? "bg-[#157F59] text-white" : "border border-[var(--border)]"}`}
                      >
                        {tr("Allow", "দিন")}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePermList(p.id, editDeny, setEditDeny, editAllow, setEditAllow)}
                        className={`rounded px-1.5 py-0.5 cursor-pointer ${editDeny.includes(p.id) ? "bg-[#B4232C] text-white" : "border border-[var(--border)]"}`}
                      >
                        {tr("Deny", "বন্ধ")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <PhysicsButton type="submit">{tx("Save Permissions")}</PhysicsButton>
          </form>
        )}

        <div className="divide-y divide-[var(--border)] text-xs">
          {users.map((u) => {
            const allowCount = u.custom_permissions?.allow?.length || 0;
            const denyCount = u.custom_permissions?.deny?.length || 0;
            return (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-medium">{u.full_name}</span>{" "}
                  <span className="font-mono text-[var(--ink-muted)]">({u.email})</span>
                  {u.phone && <span className="ml-2 font-mono text-[var(--ink-secondary)]">· {u.phone}</span>}
                  {u.is_root_admin && (
                    <span className="ml-2 rounded bg-[#00105B] px-1.5 py-0.5 font-mono text-[10px] text-[#FCF9EC]">{hierarchyLabel(100)}</span>
                  )}
                  <span className="ml-2 text-[var(--ink-muted)]">· {tr("Department:", "বিভাগ:")} {u.department || "Operations"}</span>
                  {(allowCount > 0 || denyCount > 0) && (
                    <span className="ml-2 font-mono text-[10px] text-[var(--accent)]">
                      {tr(`${allowCount} extra allowed, ${denyCount} restricted`, `${num(allowCount)}টি অতিরিক্ত অনুমতি, ${num(denyCount)}টি বন্ধ`)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--surface-tint)] px-2.5 py-0.5 text-xs">
                    {roleLabel(u.role)} · {hierarchyLabel(u.hierarchy_rank)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditUser(u)}
                    className="rounded border border-[var(--border)] px-2.5 py-0.5 hover:border-[var(--accent)] cursor-pointer"
                  >
                    {tx("Edit Access")}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature toggles */}
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">{tx("Company Module Selection")}</h2>
          <PhysicsButton onClick={saveModules}>{tx("Save Modules")}</PhysicsButton>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {MODULE_LABELS.map((m) => {
            const on = modules.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setModules((prev) => (prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]))
                }
                className={`rounded-lg border px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                  on
                    ? "border-[var(--accent)] bg-[#00105B] text-[#FCF9EC]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
                }`}
              >
                {tx(m.label)}
              </button>
            );
          })}
        </div>
      </div>

      {/* MFA */}
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" /> {tx("Two-Factor Authentication (TOTP)")}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {tx("Status")}: {me.user.mfa_enabled ? tr("Enabled", "চালু আছে") : tr("Not enabled", "চালু নেই")}
            </p>
          </div>
          {!me.user.mfa_enabled && !mfaSecret && (
            <PhysicsButton variant="secondary" onClick={startMfa}>{tx("Set Up MFA")}</PhysicsButton>
          )}
        </div>
        {mfaSecret && (
          <form onSubmit={verifyMfa} className="mt-4 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs">
            <div>{tr("Authenticator secret:", "অথেনটিকেটর গোপন কোড:")} <span className="font-mono font-medium">{mfaSecret.secret}</span></div>
            <div className="flex flex-wrap gap-2">
              <input
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder={tr("Enter 6-digit code", "৬-সংখ্যার কোড দিন")}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-sm"
              />
              <PhysicsButton type="submit">{tr("Enable MFA", "চালু করুন")}</PhysicsButton>
            </div>
          </form>
        )}
      </div>

      {/* Immutable audit logs */}
      {audits.length > 0 && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-medium">{tx("Immutable Audit Trail")}</h2>
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
            {audits.slice(0, 20).map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-[var(--border)] pb-2 last:border-0">
                <span className="font-mono">{a.action} · {a.resource_type}</span>
                <span className="font-mono text-[var(--ink-muted)]">{new Date(a.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
