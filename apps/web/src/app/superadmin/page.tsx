"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Clock, Lock, LogOut, RefreshCw, ShieldAlert, ShieldCheck, Unlock } from "lucide-react";

import {
  clearSuperadminToken,
  getSuperadminToken,
  setSuperadminToken,
  superadminFetch,
} from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { ZuvvoLogo } from "@/components/ui/ZuvvoLogo";
import type { SupportAccessRow } from "@/components/workspace/types";

type SuperTenant = {
  id: string;
  name: string;
  slug: string;
  industry: string;
  corporate_mode: boolean;
  subscription_tier: string;
  enabled_modules: string[];
  user_count: number;
  root_admin_email: string;
  root_admin_name: string;
  latest_support_request: SupportAccessRow | null;
  created_at: string;
};

type SupportWorkspace = {
  privacy_notice: string;
  support_grant: SupportAccessRow;
  tenant: {
    id: string;
    name: string;
    slug: string;
    industry: string;
    corporate_mode: boolean;
    subscription_tier: string;
    enabled_modules: string[];
    available_modules: string[];
  };
  users: Array<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    department: string;
    hierarchy_rank: number;
    is_root_admin: boolean;
    is_active: boolean;
  }>;
  config_audit_events: Array<{
    id: string;
    action: string;
    resource_type: string;
    created_at: string;
  }>;
};

export default function SuperAdminConsolePage() {
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenants, setTenants] = useState<SuperTenant[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [workspace, setWorkspace] = useState<SupportWorkspace | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const loadTenants = useCallback(async () => {
    if (!getSuperadminToken()) {
      setAuthed(false);
      return;
    }
    try {
      const list = await superadminFetch<SuperTenant[]>("/api/superadmin/tenants");
      setTenants(list);
      setAuthed(true);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Superadmin session invalid");
      clearSuperadminToken();
      setAuthed(false);
    }
  }, []);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const res = await superadminFetch<{ access_token: string }>("/api/superadmin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSuperadminToken(res.access_token);
      setPassword("");
      await loadTenants();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Superadmin sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  async function requestSupportAccess(tenantId: string) {
    const reason = (reasons[tenantId] || "").trim() || "Assist company admin with Corporate Mode or workspace settings";
    try {
      await superadminFetch(`/api/superadmin/tenants/${tenantId}/request-access`, {
        method: "POST",
        body: JSON.stringify({
          reason,
          scopes: ["corporate_mode_toggle", "modules_config", "user_hierarchy_assist"],
        }),
      });
      setNotice("30-minute support request sent to tenant Root Admin for approval.");
      await loadTenants();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Request failed");
    }
  }

  async function openSupportWorkspace(tenantId: string) {
    try {
      const ws = await superadminFetch<SupportWorkspace>(`/api/superadmin/tenants/${tenantId}/support-workspace`);
      setWorkspace(ws);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Access not approved yet");
    }
  }

  async function setCorporateMode(tenantId: string, enabled: boolean) {
    try {
      await superadminFetch(`/api/superadmin/tenants/${tenantId}/corporate-mode`, {
        method: "POST",
        body: JSON.stringify({
          enabled,
          note: enabled ? "Re-enabled by ZUVVO Super Admin" : "Reverted accidental Corporate Mode by ZUVVO Super Admin",
        }),
      });
      setNotice(enabled ? "Corporate Mode enabled." : "Corporate Mode reverted back to Standard Workspace.");
      await Promise.all([loadTenants(), openSupportWorkspace(tenantId)]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to update Corporate Mode");
    }
  }

  async function toggleUserActive(tenantId: string, userId: string, isActive: boolean) {
    try {
      await superadminFetch(`/api/superadmin/tenants/${tenantId}/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: isActive }),
      });
      await openSupportWorkspace(tenantId);
      setNotice("User status updated cleanly without exposing tenant data.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to assist user");
    }
  }

  if (!authed) {
    return (
      <main className="zuvvo-grid-bg flex min-h-screen items-center justify-center bg-[#FCF9EC] px-4 py-12 text-[#00105B]">
        <div className="w-full max-w-md rounded-[20px] border border-[#00105B]/15 bg-white p-8 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <ZuvvoLogo />
            <Link href="/login" className="text-xs font-medium text-[#6061B6] hover:underline">
              Customer login
            </Link>
          </div>
          <div>
            <h1 className="text-xl font-semibold">ZUVVO Super Admin Support Console</h1>
            <p className="mt-1 text-xs text-[#00105B]/70">
              Zero-business-data support portal. Requires 30-minute tenant Root Admin approval before editing company configuration.
            </p>
          </div>
          {notice && (
            <div className="rounded-lg border border-[#B4232C]/25 bg-[#B4232C]/10 px-3 py-2 text-xs text-[#B4232C]">
              {notice}
            </div>
          )}
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="SUPERADMIN_EMAIL"
              className="w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="SUPERADMIN_PASSWORD"
              className="w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
            />
            <PhysicsButton type="submit" disabled={loading} className="w-full">
              <ShieldCheck className="h-4 w-4" /> {loading ? "Signing in..." : "Sign in to Super Admin"}
            </PhysicsButton>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FCF9EC] px-4 py-8 text-[#00105B] sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00105B]/12 pb-4">
          <div className="flex items-center gap-3">
            <ZuvvoLogo />
            <span className="rounded-md bg-[#00105B] px-2.5 py-1 font-mono text-xs text-[#FCF9EC]">
              PLATFORM SUPER ADMIN
            </span>
          </div>
          <div className="flex items-center gap-2">
            <PhysicsButton variant="ghost" onClick={loadTenants}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </PhysicsButton>
            <PhysicsButton
              variant="ghost"
              onClick={() => {
                clearSuperadminToken();
                setAuthed(false);
                setWorkspace(null);
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </PhysicsButton>
          </div>
        </div>

        <div className="rounded-xl border border-[#6061B6]/35 bg-[#C9B5E0]/20 px-4 py-3 text-xs flex items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 text-[#00105B]" />
          <span>
            <strong>Strict Privacy Guard:</strong> Super Admin can view registered companies and resolve configuration lockouts (e.g., accidental Corporate Mode), with 30-min customer Root Admin consent and zero access to inventory, spreadsheets, customers, or orders.
          </span>
        </div>

        {notice && (
          <div className="rounded-xl border border-[#00105B]/20 bg-white px-4 py-2.5 text-xs font-medium">
            {notice}
          </div>
        )}

        {workspace && (
          <div className="rounded-[16px] border-2 border-[#6061B6] bg-white p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00105B]/10 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#6061B6]" />
                  <h2 className="text-lg font-semibold">{workspace.tenant.name} — Scoped Config Support</h2>
                </div>
                <p className="mt-0.5 text-xs text-[#00105B]/65">{workspace.privacy_notice}</p>
              </div>
              <div className="flex items-center gap-2">
                {workspace.support_grant.expires_at && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#157F59]/12 px-2.5 py-1 font-mono text-xs text-[#157F59]">
                    <Clock className="h-3.5 w-3.5" /> Ends {new Date(workspace.support_grant.expires_at).toLocaleTimeString()}
                  </span>
                )}
                <PhysicsButton variant="ghost" onClick={() => setWorkspace(null)}>Close Panel</PhysicsButton>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00105B]/12 bg-[#FCF9EC] p-4">
              <div>
                <div className="text-sm font-medium">
                  Corporate Governance Mode:{" "}
                  <span className="font-mono text-[#6061B6]">
                    {workspace.tenant.corporate_mode ? "ENABLED (LOCKED)" : "STANDARD"}
                  </span>
                </div>
                <div className="text-xs text-[#00105B]/65">
                  Subscription tier: {workspace.tenant.subscription_tier}
                </div>
              </div>
              {workspace.tenant.corporate_mode ? (
                <PhysicsButton onClick={() => setCorporateMode(workspace.tenant.id, false)}>
                  <Unlock className="h-4 w-4" /> Revert Corporate Mode to Standard
                </PhysicsButton>
              ) : (
                <PhysicsButton variant="secondary" onClick={() => setCorporateMode(workspace.tenant.id, true)}>
                  <Lock className="h-4 w-4" /> Enable Corporate Mode
                </PhysicsButton>
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[#00105B]/12 p-4 space-y-2.5 text-xs">
                <h3 className="font-semibold text-sm">User Hierarchy Roster (Config Only)</h3>
                {workspace.users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between border-b border-[#00105B]/8 pb-2 last:border-0">
                    <div>
                      <div className="font-medium">{u.full_name} ({u.role})</div>
                      <div className="font-mono text-[#00105B]/60">{u.email} · {u.department}</div>
                    </div>
                    {!u.is_root_admin && (
                      <button
                        type="button"
                        onClick={() => toggleUserActive(workspace.tenant.id, u.id, !u.is_active)}
                        className="rounded border border-[#00105B]/20 px-2 py-1 hover:border-[#6061B6] cursor-pointer"
                      >
                        {u.is_active ? "Disable" : "Reactivate"}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#00105B]/12 p-4 space-y-2 text-xs">
                <h3 className="font-semibold text-sm">Recent Config Audit Events</h3>
                {workspace.config_audit_events.map((a) => (
                  <div key={a.id} className="flex justify-between border-b border-[#00105B]/8 pb-1.5 last:border-0 font-mono">
                    <span>{a.action}</span>
                    <span className="text-[#00105B]/60">{new Date(a.created_at).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {tenants.map((t) => {
            const sup = t.latest_support_request;
            return (
              <div key={t.id} className="rounded-[16px] border border-[#00105B]/14 bg-white p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold">{t.name}</h2>
                    <p className="text-xs text-[#00105B]/65">
                      {t.industry} · {t.user_count} user(s) · Root: <span className="font-mono">{t.root_admin_email}</span>
                    </p>
                  </div>
                  <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] ${t.corporate_mode ? "bg-[#00105B] text-[#FCF9EC]" : "bg-[#F4EFE0] text-[#00105B]"}`}>
                    {t.corporate_mode ? "CORPORATE" : "STANDARD"}
                  </span>
                </div>

                {sup?.is_active ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#157F59]/10 px-3 py-2 text-xs">
                    <span className="font-medium text-[#157F59]">
                      30-Min Support Approved (expires {sup.expires_at ? new Date(sup.expires_at).toLocaleTimeString() : ""})
                    </span>
                    <PhysicsButton onClick={() => openSupportWorkspace(t.id)} className="px-3 py-1.5 text-xs">
                      Open Support Config
                    </PhysicsButton>
                  </div>
                ) : sup?.status === "pending" ? (
                  <div className="rounded-xl bg-[#B4690E]/10 px-3 py-2 text-xs text-[#B4690E]">
                    Waiting for tenant Root Admin to approve 30-min access ({sup.reason})
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      value={reasons[t.id] || ""}
                      onChange={(e) => setReasons({ ...reasons, [t.id]: e.target.value })}
                      placeholder="Support reason (e.g. Revert accidental Corporate Mode)"
                      className="flex-1 min-w-44 rounded-lg border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3 py-1.5 text-xs"
                    />
                    <PhysicsButton onClick={() => requestSupportAccess(t.id)} className="px-3 py-1.5 text-xs">
                      Request 30-Min Access
                    </PhysicsButton>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
