"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Boxes,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Truck,
  UserCheck,
  Users,
  Warehouse,
  X,
} from "lucide-react";

import { apiFetch, ApiError, clearStoredTokens, getStoredTokens } from "@/lib/api";
import { ZuvvoLogo } from "@/components/ui/ZuvvoLogo";
import { DashboardView } from "@/components/workspace/DashboardView";
import { ProductsView, SuppliersView, WarehousesView } from "@/components/workspace/CatalogViews";
import { CustomersApprovalsView } from "@/components/workspace/CustomersApprovalsView";
import { getIndustryProfile, type SectionKey } from "@/components/workspace/industryProfiles";
import { LanguageProvider, LanguageToggle, useLang } from "@/components/workspace/i18n";
import {
  DispatchReportsView,
  InventoryTransfersView,
  ProcurementReceivingView,
} from "@/components/workspace/OperationsViews";
import {
  AiInsightsView,
  ExcelImportView,
  SettingsSecurityView,
} from "@/components/workspace/ImportAiAdminViews";
import type {
  AIInsights,
  AIUsage,
  ApprovalRequestRow,
  AssistantMessageRow,
  AuditLogRow,
  AuthMe,
  CustomerRow,
  DashboardMetrics,
  DispatchRow,
  EmbeddingStatusRow,
  ImportJobRow,
  InventoryRow,
  KnowledgeDocRow,
  PermissionsCatalog,
  ProductRow,
  PurchaseOrderRow,
  SupplierRow,
  SupportAccessRow,
  TeamUserRow,
  TransferRow,
  WarehouseRow,
  WidgetConfig,
} from "@/components/workspace/types";

type NavItem = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  moduleKeys?: string[];
};

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard Overview", icon: LayoutDashboard },
  { id: "products", label: "Products & Catalog", icon: Boxes },
  { id: "warehouses", label: "Warehouses & Storage", icon: Warehouse, moduleKeys: ["warehouses"] },
  { id: "suppliers", label: "Suppliers & Vendors", icon: Users, moduleKeys: ["suppliers"] },
  { id: "customers", label: "Customers & Approvals", icon: UserCheck },
  { id: "procurement", label: "Purchase Orders", icon: PackageCheck, moduleKeys: ["procurement", "receiving"] },
  { id: "inventory", label: "Inventory & Transfers", icon: Boxes, moduleKeys: ["inventory", "transfers"] },
  { id: "reports", label: "Dispatch Memos & Reports", icon: Truck, moduleKeys: ["dispatch", "reporting"] },
  { id: "imports", label: "Excel & CSV Upload", icon: FileSpreadsheet, moduleKeys: ["ai_import"] },
  { id: "ai", label: "AI Assistant & Insights", icon: Sparkles, moduleKeys: ["ai_insights"] },
  { id: "settings", label: "Settings, Team & Security", icon: Settings },
];

function WorkspaceShell() {
  const { lang, tx, tr, num, industryLabel } = useLang();
  const router = useRouter();
  const [tab, setTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [theme, setTheme] = useState<"cream" | "navy">("cream");
  const [toast, setToast] = useState("");

  const [me, setMe] = useState<AuthMe | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [pos, setPos] = useState<PurchaseOrderRow[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [transfers, setTransfers] = useState<TransferRow[]>([]);
  const [dispatches, setDispatches] = useState<DispatchRow[]>([]);
  const [imports, setImports] = useState<ImportJobRow[]>([]);
  const [insights, setInsights] = useState<AIInsights | null>(null);
  const [usage, setUsage] = useState<AIUsage | null>(null);
  const [users, setUsers] = useState<TeamUserRow[]>([]);
  const [audits, setAudits] = useState<AuditLogRow[]>([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState<KnowledgeDocRow[]>([]);
  const [assistantHistory, setAssistantHistory] = useState<AssistantMessageRow[]>([]);
  const [embeddingStatus, setEmbeddingStatus] = useState<EmbeddingStatusRow | null>(null);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequestRow[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportAccessRow[]>([]);
  const [permissionsCatalog, setPermissionsCatalog] = useState<PermissionsCatalog | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? "" : curr)), 4500);
  }, []);

  const loadAll = useCallback(async () => {
    const { access } = getStoredTokens();
    if (!access) {
      router.replace("/login");
      return;
    }
    try {
      const profile = await apiFetch<AuthMe>("/api/auth/me");
      setMe(profile);
      if (profile.tenant.dashboard_config?.theme === "navy") {
        setTheme("navy");
      }

      const [mRes, pRes, wRes, sRes, poRes, iRes, tRes, dRes, impRes, aiRes, uRes] = await Promise.all([
        apiFetch<DashboardMetrics>("/api/dashboard/metrics"),
        apiFetch<ProductRow[]>("/api/products"),
        apiFetch<WarehouseRow[]>("/api/warehouses"),
        apiFetch<SupplierRow[]>("/api/suppliers"),
        apiFetch<PurchaseOrderRow[]>("/api/purchase-orders"),
        apiFetch<InventoryRow[]>("/api/inventory"),
        apiFetch<TransferRow[]>("/api/transfers"),
        apiFetch<DispatchRow[]>("/api/dispatches"),
        apiFetch<ImportJobRow[]>("/api/imports"),
        apiFetch<AIInsights>(`/api/ai/insights?lang=${lang}`),
        apiFetch<AIUsage>("/api/ai/usage"),
      ]);
      setMetrics(mRes);
      setProducts(pRes);
      setWarehouses(wRes);
      setSuppliers(sRes);
      setPos(poRes);
      setInventory(iRes);
      setTransfers(tRes);
      setDispatches(dRes);
      setImports(impRes);
      setInsights(aiRes);
      setUsage(uRes);

      // Load RBAC, Audit Logs & v1 RAG context when role permits
      apiFetch<TeamUserRow[]>("/api/users").then(setUsers).catch(() => setUsers([]));
      apiFetch<AuditLogRow[]>("/api/audit-logs").then(setAudits).catch(() => setAudits([]));
      apiFetch<CustomerRow[]>("/api/customers").then(setCustomers).catch(() => setCustomers([]));
      apiFetch<ApprovalRequestRow[]>("/api/approvals").then(setApprovals).catch(() => setApprovals([]));
      apiFetch<SupportAccessRow[]>("/api/support-access").then(setSupportRequests).catch(() => setSupportRequests([]));
      apiFetch<PermissionsCatalog>("/api/tenant/permissions-catalog").then(setPermissionsCatalog).catch(() => setPermissionsCatalog(null));
      apiFetch<KnowledgeDocRow[]>("/api/v1/ai/knowledge").then(setKnowledgeDocs).catch(() => setKnowledgeDocs([]));
      apiFetch<AssistantMessageRow[]>("/api/v1/ai/assistant/history").then(setAssistantHistory).catch(() => setAssistantHistory([]));
      apiFetch<EmbeddingStatusRow>("/api/v1/ai/embeddings/status").then(setEmbeddingStatus).catch(() => setEmbeddingStatus(null));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearStoredTokens();
        router.replace("/login");
      } else {
        notify(err instanceof Error ? err.message : "Failed to load workspace");
      }
    }
  }, [lang, notify, router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function saveDashboardConfig(nextWidgets: WidgetConfig[]) {
    await apiFetch("/api/dashboard/config", {
      method: "PUT",
      body: JSON.stringify({ widgets: nextWidgets, theme }),
    });
    await loadAll();
  }

  async function toggleTheme() {
    const nextTheme = theme === "cream" ? "navy" : "cream";
    setTheme(nextTheme);
    if (me) {
      apiFetch("/api/dashboard/config", {
        method: "PUT",
        body: JSON.stringify({
          widgets: me.tenant.dashboard_config?.widgets || [],
          theme: nextTheme,
        }),
      }).catch(() => {});
    }
  }

  function logout() {
    clearStoredTokens();
    router.push("/login");
  }

  if (!me) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCF9EC] text-[#00105B]">
        <div className="space-y-2 text-center">
          <ZuvvoLogo />
          <p className="text-xs text-[#00105B]/65">{tx("Loading tenant workspace...")}</p>
        </div>
      </div>
    );
  }

  const enabledSet = new Set(me.tenant.enabled_modules);
  const industryProfile = getIndustryProfile(me.tenant.industry, products, lang);
  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.moduleKeys || item.moduleKeys.some((k) => enabledSet.has(k))
  ).map((item) => ({
    ...item,
    label: industryProfile.navLabels[item.id as SectionKey] || tx(item.label),
  }));
  const lowAlerts = metrics?.low_stock_items || [];
  const pendingApprovalCount = approvals.filter((a) => a.status === "pending").length;
  const pendingSupportReq = supportRequests.find((s) => s.status === "pending");

  async function respondSupportBanner(id: string, decision: "approve" | "deny") {
    try {
      await apiFetch(`/api/support-access/${id}/decide`, {
        method: "POST",
        body: JSON.stringify({ decision }),
      });
      await loadAll();
      notify(decision === "approve" ? "Granted 30-min ZUVVO Super Admin configuration access." : "Denied Super Admin support request.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update support consent");
    }
  }

  return (
    <div className={`${theme === "navy" ? "dark" : ""} zuvvo-app-shell min-h-screen bg-[var(--bg)] text-[var(--ink)]`}>
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-4 lg:flex">
          <div>
            <div className="flex items-center justify-between px-2 py-2">
              <Link href="/">
                <ZuvvoLogo light={theme === "navy"} />
              </Link>
            </div>
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5">
              <div className="truncate text-xs font-medium">{me.tenant.name}</div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                {me.tenant.corporate_mode ? tx("Corporate Governance") : tx("Standard Workspace")}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-[var(--accent)]">
                {industryLabel(me.tenant.industry)}
              </div>
            </div>

            <nav className="mt-6 space-y-1" aria-label="Workspace navigation">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors cursor-pointer ${
                      active
                        ? "bg-[#00105B] text-[#FCF9EC] font-medium"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-tint)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.id === "customers" && pendingApprovalCount > 0 && (
                      <span className="rounded bg-[#B4690E] px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {pendingApprovalCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-[var(--ink-secondary)] hover:bg-[var(--surface-tint)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} /> {tx("Sign out")}
          </button>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-64 bg-[var(--surface)] p-4 shadow-xl border-r border-[var(--border)]">
              <div className="flex items-center justify-between">
                <ZuvvoLogo light={theme === "navy"} />
                <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-6 space-y-1">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm ${
                        tab === item.id ? "bg-[#00105B] text-[#FCF9EC]" : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="flex-1 bg-black/35" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* Main Workspace Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/92 px-4 backdrop-blur-md sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="rounded-lg border border-[var(--border)] p-1.5 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-mono text-xs text-[var(--ink-muted)]">
                {industryProfile.badgeLabel}
              </span>
            </div>

            <div className="relative flex items-center gap-2">
              <LanguageToggle />

              <button
                type="button"
                onClick={() => setTab("ai")}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> {tx("AI Assistant")}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer"
              >
                {theme === "cream" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {lowAlerts.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                )}
              </button>

              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs">
                <span className="font-medium">{me.user.full_name}</span>
              </div>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-72 rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] p-4 shadow-lg">
                  <div className="text-xs font-semibold">
                    {tx("Low Stock Notifications")} ({num(lowAlerts.length)})
                  </div>
                  {lowAlerts.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--ink-muted)]">{tx("No reorder alerts right now.")}</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {lowAlerts.slice(0, 5).map((a) => (
                        <li key={a.product_id} className="flex justify-between">
                          <span className="truncate pr-2">{a.name}</span>
                          <span className="font-mono text-[#B4232C]">{num(a.on_hand)}/{num(a.reorder_point)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </header>

          {toast && (
            <div className="mx-4 mt-4 rounded-[10px] border border-[var(--accent)] bg-[var(--surface-lavender)] px-4 py-2.5 text-xs font-medium sm:mx-8">
              {toast}
            </div>
          )}

          {pendingSupportReq && (
            <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#B4690E]/45 bg-[#B4690E]/12 px-4 py-3 text-xs sm:mx-8">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B4690E]" />
                <div>
                  <div className="font-semibold text-[var(--ink)]">
                    {tx("ZUVVO SUPER ADMIN ASKING FOR ACCESS FOR 30 MINS")}
                  </div>
                  <div className="mt-0.5 text-[var(--ink-secondary)]">
                    {tr(
                      `Reason: ${pendingSupportReq.reason} · Config-only assistance (zero access to business data, stock, spreadsheets, customers, or orders).`,
                      `কারণ: ${pendingSupportReq.reason} · শুধুমাত্র সেটিংস সহায়তা (আপনার স্টক, এক্সেল, ক্রেতা বা অর্ডারের কোনো তথ্য দেখা যাবে না)।`
                    )}
                  </div>
                </div>
              </div>
              {me.user.is_root_admin && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void respondSupportBanner(pendingSupportReq.id, "approve")}
                    className="rounded-lg bg-[#00105B] px-3 py-1.5 font-medium text-[#FCF9EC] cursor-pointer"
                  >
                    {tx("Allow 30 Mins")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void respondSupportBanner(pendingSupportReq.id, "deny")}
                    className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 font-medium cursor-pointer"
                  >
                    {tx("Deny")}
                  </button>
                </div>
              )}
            </div>
          )}

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">
            {tab === "dashboard" && (
              <DashboardView
                me={me}
                metrics={metrics}
                products={products}
                suppliers={suppliers}
                customers={customers}
                widgets={me.tenant.dashboard_config?.widgets || []}
                theme={theme}
                onSaveConfig={saveDashboardConfig}
                onReload={loadAll}
                onNavigate={setTab}
                onNotify={notify}
              />
            )}
            {tab === "products" && (
              <ProductsView me={me} products={products} onReload={loadAll} onNotify={notify} onNavigate={setTab} />
            )}
            {tab === "warehouses" && (
              <WarehousesView me={me} products={products} warehouses={warehouses} onReload={loadAll} onNotify={notify} onNavigate={setTab} />
            )}
            {tab === "suppliers" && (
              <SuppliersView me={me} products={products} suppliers={suppliers} onReload={loadAll} onNotify={notify} onNavigate={setTab} />
            )}
            {tab === "customers" && (
              <CustomersApprovalsView
                me={me}
                products={products}
                customers={customers}
                approvals={approvals}
                onReload={loadAll}
                onNotify={notify}
                onNavigate={setTab}
              />
            )}
            {tab === "procurement" && (
              <ProcurementReceivingView
                me={me}
                pos={pos}
                suppliers={suppliers}
                warehouses={warehouses}
                products={products}
                onReload={loadAll}
                onNotify={notify}
                onNavigate={setTab}
              />
            )}
            {tab === "inventory" && (
              <InventoryTransfersView
                me={me}
                inventory={inventory}
                transfers={transfers}
                products={products}
                warehouses={warehouses}
                onReload={loadAll}
                onNotify={notify}
                onNavigate={setTab}
              />
            )}
            {tab === "reports" && (
              <DispatchReportsView
                me={me}
                dispatches={dispatches}
                warehouses={warehouses}
                products={products}
                customers={customers}
                onReload={loadAll}
                onNotify={notify}
                onNavigate={setTab}
              />
            )}
            {tab === "imports" && (
              <ExcelImportView me={me} products={products} imports={imports} onReload={loadAll} onNotify={notify} onNavigate={setTab} />
            )}
            {tab === "ai" && (
              <AiInsightsView
                me={me}
                products={products}
                insights={insights}
                usage={usage}
                knowledgeDocs={knowledgeDocs}
                assistantHistory={assistantHistory}
                embeddingStatus={embeddingStatus}
                warehouses={warehouses}
                onReload={loadAll}
                onNotify={notify}
                onNavigate={setTab}
              />
            )}
            {tab === "settings" && (
              <SettingsSecurityView
                me={me}
                users={users}
                audits={audits}
                supportRequests={supportRequests}
                catalog={permissionsCatalog}
                onReload={loadAll}
                onNotify={notify}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <LanguageProvider>
      <WorkspaceShell />
    </LanguageProvider>
  );
}
