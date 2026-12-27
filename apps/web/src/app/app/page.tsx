"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ShoppingCart,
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
import { getIndustryProfile, type SectionKey } from "@/components/workspace/industryProfiles";
import { LanguageProvider, LanguageToggle, useLang } from "@/components/workspace/i18n";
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

const ProductsView = dynamic(() => import("@/components/workspace/CatalogViews").then((m) => m.ProductsView));
const SuppliersView = dynamic(() => import("@/components/workspace/CatalogViews").then((m) => m.SuppliersView));
const WarehousesView = dynamic(() => import("@/components/workspace/CatalogViews").then((m) => m.WarehousesView));
const CustomersApprovalsView = dynamic(() =>
  import("@/components/workspace/CustomersApprovalsView").then((m) => m.CustomersApprovalsView),
);
const DispatchReportsView = dynamic(() =>
  import("@/components/workspace/OperationsViews").then((m) => m.DispatchReportsView),
);
const InventoryTransfersView = dynamic(() =>
  import("@/components/workspace/OperationsViews").then((m) => m.InventoryTransfersView),
);
const ProcurementReceivingView = dynamic(() =>
  import("@/components/workspace/OperationsViews").then((m) => m.ProcurementReceivingView),
);
const AiInsightsView = dynamic(() =>
  import("@/components/workspace/ImportAiAdminViews").then((m) => m.AiInsightsView),
);
const ExcelImportView = dynamic(() =>
  import("@/components/workspace/ImportAiAdminViews").then((m) => m.ExcelImportView),
);
const SettingsSecurityView = dynamic(() =>
  import("@/components/workspace/ImportAiAdminViews").then((m) => m.SettingsSecurityView),
);

const Commerce = dynamic(() => import("@/components/workspace/Commerce"));

type NavItem = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  moduleKeys?: string[];
};

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard Overview", icon: LayoutDashboard },
  { id: "commerce", label: "Sales & accounts", icon: ShoppingCart, moduleKeys: ["inventory"] },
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

  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const loadAll = useCallback(async () => {
    const { access } = getStoredTokens();
    if (!access) {
      router.replace("/login");
      return;
    }
    try {
      const profile = await apiFetch<AuthMe>("/api/auth/me");
      const [dashboard, items, sites] = await Promise.all([
        apiFetch<DashboardMetrics>("/api/dashboard/metrics"),
        apiFetch<ProductRow[]>("/api/products"),
        apiFetch<WarehouseRow[]>("/api/warehouses"),
      ]);
      setMe(profile);
      setTheme(profile.tenant.dashboard_config?.theme ?? "cream");
      setMetrics(dashboard);
      setProducts(items);
      setWarehouses(sites);
      setLoadError("");
      setRevision((value) => value + 1);
      apiFetch<ApprovalRequestRow[]>("/api/approvals")
        .then(setApprovals)
        .catch(() => setApprovals([]));
      apiFetch<SupportAccessRow[]>("/api/support-access")
        .then(setSupportRequests)
        .catch(() => setSupportRequests([]));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearStoredTokens();
        router.replace("/login");
      } else {
        setLoadError(err instanceof Error ? err.message : "Failed to load workspace");
      }
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const [sectionError, setSectionError] = useState("");
  const [loadedTab, setLoadedTab] = useState("");
  // Load secondary records only while their section is in use.
  useEffect(() => {
    if (!revision) return;
    let current = true;
    setSectionError("");
    const requests: Promise<void>[] = [];
    function read<T>(path: string, update: (data: T) => void) {
      requests.push(
        apiFetch<T>(path)
          .then((data) => {
            if (current) update(data);
          })
          .catch((err) => {
            if (current) setSectionError(err instanceof Error ? err.message : "Could not load section");
          }),
      );
    }
    if (tab === "suppliers" || tab === "procurement") read<SupplierRow[]>("/api/suppliers", setSuppliers);
    if (tab === "commerce") read<InventoryRow[]>("/api/inventory", setInventory);
    if (tab === "customers" || tab === "reports" || tab === "commerce")
      read<CustomerRow[]>("/api/customers", setCustomers);
    if (tab === "procurement") read<PurchaseOrderRow[]>("/api/purchase-orders", setPos);
    if (tab === "inventory") {
      read<InventoryRow[]>("/api/inventory", setInventory);
      read<TransferRow[]>("/api/transfers", setTransfers);
    }
    if (tab === "reports") read<DispatchRow[]>("/api/dispatches", setDispatches);
    if (tab === "imports") read<ImportJobRow[]>("/api/imports", setImports);
    if (tab === "ai") {
      read<AIInsights>(`/api/ai/insights?lang=${lang}`, setInsights);
      read<AIUsage>("/api/ai/usage", setUsage);
      read<KnowledgeDocRow[]>("/api/v1/ai/knowledge", setKnowledgeDocs);
      read<AssistantMessageRow[]>("/api/v1/ai/assistant/history", setAssistantHistory);
      read<EmbeddingStatusRow>("/api/v1/ai/embeddings/status", setEmbeddingStatus);
    }
    if (tab === "settings") {
      read<TeamUserRow[]>("/api/users", setUsers);
      read<AuditLogRow[]>("/api/audit-logs", setAudits);
      read<PermissionsCatalog>("/api/tenant/permissions-catalog", setPermissionsCatalog);
    }
    Promise.all(requests).then(() => {
      if (current) setLoadedTab(tab);
    });
    return () => {
      current = false;
    };
  }, [revision, tab, lang]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab]);

  const [alerts, setAlerts] = useState<DashboardMetrics["low_stock_items"]>();
  const [stockNotice, setStockNotice] = useState("");
  const [alertError, setAlertError] = useState(false);
  useEffect(() => {
    if (!me?.tenant.enabled_modules.includes("inventory")) return;
    let active = true,
      running = false;
    const supportsCommerce = Boolean(me.tenant.currency);
    const snapshot = (rows: ProductRow[]) =>
      rows
        .filter((p) => p.total_stock <= p.reorder_point)
        .map((p) => ({
          product_id: p.id,
          name: p.name,
          sku: p.sku,
          on_hand: p.total_stock,
          reorder_point: p.reorder_point,
        }));
    let initial = true;
    async function refreshAlerts() {
      if (document.hidden || running) return;
      running = true;
      try {
        const next = initial
          ? snapshot(products)
          : supportsCommerce
            ? await apiFetch<DashboardMetrics["low_stock_items"]>("/api/commerce/alerts")
            : snapshot(await apiFetch<ProductRow[]>("/api/products"));
        initial = false;
        if (!active) return;
        setAlertError(false);
        setAlerts(next);
        const key = "zuvvo.stock." + me!.tenant.id + "." + me!.user.id;
        const previous = JSON.parse(sessionStorage.getItem(key) || "{}");
        const changes = next.filter(
          (a) => previous[a.product_id] === undefined || previous[a.product_id] > a.on_hand,
        );
        sessionStorage.setItem(
          key,
          JSON.stringify(Object.fromEntries(next.map((a) => [a.product_id, a.on_hand]))),
        );
        if (!changes.length) setStockNotice("");
        if (changes.length) {
          const message =
            tr("Low stock", "মজুদ কম") +
            " · " +
            changes
              .slice(0, 3)
              .map((a) => a.name + " (" + num(a.on_hand) + ")")
              .join(", ");
          setStockNotice(message);
          setTimeout(() => setStockNotice((old) => (old === message ? "" : old)), 5500);
          if (
            "Notification" in window &&
            Notification.permission === "granted" &&
            localStorage.getItem(key + ".notify") === "yes"
          ) {
            try {
              new Notification(me!.tenant.name, { body: message, tag: key });
            } catch {
              /* In-app alert remains available. */
            }
          }
        }
      } catch {
        if (active) setAlertError(true);
      } finally {
        running = false;
      }
    }
    void refreshAlerts();
    const timer = setInterval(refreshAlerts, 60000);
    document.addEventListener("visibilitychange", refreshAlerts);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshAlerts);
    };
  }, [me, products, num, tr]);

  const [desktopAlerts, setDesktopAlerts] = useState(false);
  useEffect(() => {
    if (me)
      setDesktopAlerts(
        localStorage.getItem("zuvvo.stock." + me.tenant.id + "." + me.user.id + ".notify") === "yes" &&
          "Notification" in window &&
          Notification.permission === "granted",
      );
  }, [me]);
  async function toggleAlerts() {
    if (!me) return;
    if (
      !desktopAlerts &&
      (!("Notification" in window) || (await Notification.requestPermission()) !== "granted")
    ) {
      notify(tr("Desktop notifications unavailable. In-app alerts remain on.", "অ্যাপের ভেতরে সতর্কতা চালু আছে।"));
      return;
    }
    localStorage.setItem(
      "zuvvo.stock." + me.tenant.id + "." + me.user.id + ".notify",
      desktopAlerts ? "no" : "yes",
    );
    setDesktopAlerts(!desktopAlerts);
  }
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

  if (loadError)
    return (
      <main role="alert" className="mx-auto max-w-md space-y-4 p-8">
        <ZuvvoLogo />
        <p>
          {tr("Couldn’t refresh your workspace.", "ওয়ার্কস্পেস লোড করা যায়নি।")} {loadError}
        </p>
        <button className="cursor-pointer underline" onClick={loadAll}>
          {tr("Reload records", "আবার দেখুন")}
        </button>
      </main>
    );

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
    (item) =>
      (!item.moduleKeys || item.moduleKeys.some((k) => enabledSet.has(k))) &&
      (item.id !== "commerce" ||
        (me.tenant.currency && me.user.role !== "viewer" && (!me.tenant.corporate_mode || me.user.is_root_admin))),
  ).map((item) => ({
    ...item,
    label:
      item.id === "commerce"
        ? tr("Sales & accounts", "বিক্রয় ও হিসাব")
        : industryProfile.navLabels[item.id as SectionKey] || tx(item.label),
  }));
  const lowAlerts = alerts ?? metrics?.low_stock_items ?? [];
  const pendingApprovalCount = approvals.filter((a) => a.status === "pending").length;
  const pendingSupportReq = supportRequests.find((s) => s.status === "pending");

  async function respondSupportBanner(id: string, decision: "approve" | "deny") {
    try {
      await apiFetch(`/api/support-access/${id}/decide`, {
        method: "POST",
        body: JSON.stringify({ decision }),
      });
      await loadAll();
      notify(
        decision === "approve"
          ? "Granted 30-min ZUVVO Super Admin configuration access."
          : "Denied Super Admin support request.",
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update support consent");
    }
  }

  return (
    <div
      className={`${theme === "navy" ? "dark" : ""} zuvvo-app-shell min-h-screen bg-[var(--bg)] text-[var(--ink)]`}
    >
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
                    aria-current={tab === item.id ? "page" : undefined}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] leading-5 transition-colors cursor-pointer ${
                      active
                        ? "bg-[#00105B] text-[#FCF9EC] font-medium"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-tint)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="flex-1">{item.label}</span>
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
            <div className="w-64 overflow-y-auto bg-[var(--surface)] p-4 shadow-xl border-r border-[var(--border)]">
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
                      aria-current={tab === item.id ? "page" : undefined}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] leading-5 ${
                        tab === item.id ? "bg-[#00105B] text-[#FCF9EC]" : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <button type="button" onClick={logout} className="mt-4 flex items-center gap-2 p-3 text-sm">
                <LogOut size={16} />
                {tx("Sign out")}
              </button>
            </div>
            <div className="flex-1 bg-black/35" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* Main Workspace Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/92 px-4 backdrop-blur-md sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="rounded-lg border border-[var(--border)] p-1.5 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="truncate pr-2 text-sm font-semibold">{me.tenant.name}</span>
            </div>

            <div className="relative flex items-center gap-2">
              <LanguageToggle />

              {enabledSet.has("ai_insights") && (
                <button
                  type="button"
                  onClick={() => setTab("ai")}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> {tx("AI Assistant")}
                </button>
              )}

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
                  {enabledSet.has("inventory") && (
                    <button onClick={toggleAlerts} className="cursor-pointer py-2 text-xs underline">
                      {desktopAlerts
                        ? tr("Turn off desktop alerts", "ডেস্কটপ সতর্কতা বন্ধ করুন")
                        : tr("Enable desktop alerts", "ডেস্কটপ সতর্কতা চালু করুন")}
                    </button>
                  )}
                  {alertError && (
                    <p className="text-xs">{tr("Alerts may be out of date.", "তথ্য হালনাগাদ করা যায়নি।")}</p>
                  )}
                  {lowAlerts.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--ink-muted)]">{tx("No reorder alerts right now.")}</p>
                  ) : (
                    <ul className="mt-2 max-h-72 overflow-auto space-y-2 text-xs">
                      {lowAlerts.map((a) => (
                        <li key={a.product_id} className="flex justify-between">
                          <span className="truncate pr-2">{a.name}</span>
                          <span className="font-mono text-[#B4232C]">
                            {num(a.on_hand)}/{num(a.reorder_point)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </header>

          {(toast || stockNotice) && (
            <div
              role="status"
              className="mx-4 mt-4 rounded-[10px] border border-[var(--accent)] bg-[var(--surface-lavender)] px-4 py-2.5 text-xs font-medium sm:mx-8"
            >
              {toast || stockNotice}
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
                      `কারণ: ${pendingSupportReq.reason} · শুধুমাত্র সেটিংস সহায়তা (আপনার স্টক, এক্সেল, ক্রেতা বা অর্ডারের কোনো তথ্য দেখা যাবে না)।`,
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
            {sectionError && tab !== "dashboard" && (
              <div role="alert" className="mb-5 rounded-lg border border-amber-400 p-4 text-sm">
                {tr(
                  "Some records couldn’t be loaded. Figures may be incomplete.",
                  "কিছু তথ্য লোড হয়নি। হিসাব অসম্পূর্ণ হতে পারে।",
                )}{" "}
                {sectionError}
                <button
                  className="ml-3 cursor-pointer underline"
                  onClick={() => setRevision((value) => value + 1)}
                >
                  {tr("Retry", "আবার চেষ্টা করুন")}
                </button>
              </div>
            )}
            {tab !== "dashboard" && loadedTab !== tab ? (
              <p role="status" className="text-sm">
                {tr("Loading records…", "তথ্য লোড হচ্ছে…")}
              </p>
            ) : (
              <>
                {tab === "commerce" && (
                  <Commerce
                    me={me}
                    products={products}
                    warehouses={warehouses}
                    inventory={inventory}
                    customers={customers}
                    reload={loadAll}
                    navigate={setTab}
                  />
                )}
                {tab === "dashboard" && (
                  <DashboardView
                    me={me}
                    metrics={metrics}
                    warehouses={warehouses}
                    products={products}
                    widgets={me.tenant.dashboard_config?.widgets || []}
                    theme={theme}
                    onSaveConfig={saveDashboardConfig}
                    onReload={loadAll}
                    onNavigate={setTab}
                    onNotify={notify}
                  />
                )}
                {tab === "products" && (
                  <ProductsView
                    me={me}
                    products={products}
                    onReload={loadAll}
                    onNotify={notify}
                    onNavigate={setTab}
                  />
                )}
                {tab === "warehouses" && (
                  <WarehousesView
                    me={me}
                    products={products}
                    warehouses={warehouses}
                    onReload={loadAll}
                    onNotify={notify}
                    onNavigate={setTab}
                  />
                )}
                {tab === "suppliers" && (
                  <SuppliersView
                    me={me}
                    products={products}
                    suppliers={suppliers}
                    onReload={loadAll}
                    onNotify={notify}
                    onNavigate={setTab}
                  />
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
                  <ExcelImportView
                    me={me}
                    products={products}
                    imports={imports}
                    onReload={loadAll}
                    onNotify={notify}
                    onNavigate={setTab}
                  />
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
              </>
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
