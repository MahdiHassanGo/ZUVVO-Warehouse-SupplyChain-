"use client";

import React, { useState } from "react";
import { ChevronDown, SlidersHorizontal, Sparkles } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { PhysicsButton, CursorRevealCard } from "@/components/motion/effects";
import { FirstStock } from "./FirstStock";
import { SectionPageHeader } from "./SectionGuide";
import { getIndustryProfile } from "./industryProfiles";
import { isDepot } from "./Materials";
import { useLang } from "./i18n";
import type { AuthMe, DashboardMetrics, ProductRow, WarehouseRow, WidgetConfig } from "./types";

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: "kpi_skus", title: "Total Tracked Items", size: "sm", enabled: true },
  { id: "kpi_stock", title: "Total Stock Units", size: "sm", enabled: true },
  { id: "kpi_low_stock", title: "Low Stock Warnings", size: "sm", enabled: true },
  { id: "kpi_open_pos", title: "Open Supplier Orders", size: "sm", enabled: true },
  { id: "chart_movements", title: "Stock Ledger Velocity", size: "lg", enabled: true },
  { id: "list_low_stock", title: "Reorder Watchlist", size: "md", enabled: true },
];

export function DashboardView({
  me,
  warehouses,
  metrics,
  products = [],
  widgets,
  theme,
  onSaveConfig,
  onReload,
  onNavigate,
  onNotify,
}: {
  me: AuthMe;
  warehouses: WarehouseRow[];
  metrics: DashboardMetrics | null;
  products?: ProductRow[];
  widgets: WidgetConfig[];
  theme: "cream" | "navy";
  onSaveConfig: (next: WidgetConfig[]) => Promise<void>;
  onReload: () => Promise<void>;
  onNavigate: (tab: string) => void;
  onNotify: (msg: string) => void;
}) {
  const { lang, tx, tr, num } = useLang();
  const activeWidgets = widgets.length ? widgets : DEFAULT_WIDGETS;
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);

  const isEnabled = (id: string) => activeWidgets.find((w) => w.id === id)?.enabled ?? true;

  async function toggleWidget(id: string) {
    const next = activeWidgets.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w));
    await onSaveConfig(next);
  }

  async function applyAiRecommendation() {
    setAiBusy(true);
    try {
      const rec = await apiFetch<{
        recommended_widgets: WidgetConfig[];
        rationale: string;
        provider_mode: string;
      }>("/api/ai/dashboard-recommendations", { method: "POST" });
      await onSaveConfig(rec.recommended_widgets);
      onNotify(`Applied dashboard layout (${rec.provider_mode}): ${rec.rationale}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not load AI recommendation");
    } finally {
      setAiBusy(false);
    }
  }

  if (!metrics) {
    return (
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-[14px] border border-[var(--border)] bg-[var(--surface)]"
          />
        ))}
      </div>
    );
  }

  const enabled = new Set(me.tenant.enabled_modules);
  const owner = me.user.is_root_admin || me.user.role === "owner";
  const starting = owner && !metrics.recent_movements.length && !metrics.kpis.total_units;
  const guided = starting && enabled.has("warehouses") && enabled.has("inventory");
  const first =
    metrics.recent_movements.length === 1 && metrics.recent_movements[0].note === "Opening stock"
      ? metrics.recent_movements[0]
      : null;
  const totals = new Map<string, number>();
  for (const item of products) {
    const unit = item.unit.trim() || tr("units", "একক");
    totals.set(unit, (totals.get(unit) || 0) + item.total_stock);
  }
  const showUnit = (unit: string | undefined, value: number) =>
    unit === "bag" ? tr(Math.abs(value) === 1 ? "bag" : "bags", "বস্তা") : unit === "kg" ? tr("kg", "কেজি") : unit;
  const unitTotals = Array.from(totals, ([unit, value]) => ({
    unit,
    label: showUnit(unit, value),
    quantity: num(value.toLocaleString("en-US")),
  }));
  const expandable = unitTotals.length > 2 && isEnabled("kpi_stock");
  const unitTitle = tr("Stock by unit", "একক অনুযায়ী মজুদ");
  const costTitle = tr("Stock at cost", "ক্রয়মূল্য");
  const currency = me.tenant.currency || "USD";
  const cost = num(metrics.kpis.inventory_value.toLocaleString("en-US"));
  const kpiCards = [
    {
      id: "kpi_skus",
      label: profile.terms.itemPlural,
      value: num(metrics.kpis.total_skus.toLocaleString()),
      meta: tr(
        `Storage sites · ${metrics.kpis.total_warehouses}`,
        `${num(metrics.kpis.total_warehouses)}টি ${profile.terms.warehousePlural} চালু আছে`,
      ),
    },
    {
      id: "kpi_stock",
      label: expandable ? costTitle : unitTitle,
      value: expandable ? (
        <span className="flex flex-wrap items-baseline gap-x-1.5 text-lg sm:text-xl xl:text-2xl">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">{currency}</span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{cost}</span>
        </span>
      ) : unitTotals.length ? (
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {unitTotals.map(({ unit, label, quantity }) => (
            <span key={unit} className="min-w-0 [overflow-wrap:anywhere]">
              {quantity} <span className="text-sm font-medium text-[var(--ink-secondary)]">{label}</span>
            </span>
          ))}
        </span>
      ) : (
        num(metrics.kpis.total_units.toLocaleString())
      ),
      meta: expandable ? (
        <button
          type="button"
          aria-expanded={unitsOpen}
          aria-controls="stock-units"
          onClick={() => setUnitsOpen((open) => !open)}
          className="group -my-2 flex cursor-pointer items-center gap-1 rounded py-2 text-left font-semibold text-[var(--accent)] hover:underline"
        >
          <span>
            {unitTitle} ({num(unitTotals.length)})
          </span>
          <ChevronDown size={15} className="shrink-0 group-aria-expanded:rotate-180" />
        </button>
      ) : (
        costTitle + " · " + currency + " " + cost
      ),
    },
    {
      id: "kpi_low_stock",
      label: tx("Low Stock Warnings"),
      value: num(metrics.kpis.low_stock_count.toLocaleString()),
      meta: tx("Items at or below safety level"),
    },
    {
      id: "kpi_open_pos",
      label: tr(`Open ${profile.terms.supplierSingular} Orders`, `খোলা ${profile.terms.supplierSingular} অর্ডার`),
      value: num(metrics.kpis.open_purchase_orders.toLocaleString()),
      meta: tr(
        `${metrics.kpis.total_dispatches} ${profile.terms.customerSingular.toLowerCase()} dispatches recorded`,
        `${num(metrics.kpis.total_dispatches)}টি ${profile.terms.customerSingular} ডেলিভারি রেকর্ড হয়েছে`,
      ),
    },
  ].filter((c) => isEnabled(c.id));

  const units = new Map(products.map((p) => [p.sku, p.unit]));
  const maxChange = new Map<string, number>();
  for (const m of metrics.recent_movements.slice(0, 7)) {
    const key = units.get(m.sku) || m.sku;
    maxChange.set(key, Math.max(maxChange.get(key) || 1, Math.abs(m.qty_delta)));
  }

  return (
    <div className="space-y-6">
      <SectionPageHeader
        profile={profile}
        section="dashboard"
        title={tr("Stock overview", "মজুদের সারসংক্ষেপ")}
        subtitle={
          starting
            ? tr("Start with your own records.", "নিজের তথ্য দিয়ে শুরু করুন।")
            : tr("Current inventory across all sites.", "সব স্থানের বর্তমান মজুদ।")
        }
        onReload={onReload}
        onNotify={onNotify}
        onNavigate={onNavigate}
        actions={
          !starting && (
            <>
              {enabled.has("ai_insights") && !starting && (
                <PhysicsButton variant="ghost" onClick={applyAiRecommendation} disabled={aiBusy}>
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
                  {aiBusy ? tx("Analyzing...") : tx("AI Tailor Layout")}
                </PhysicsButton>
              )}
              <PhysicsButton variant="ghost" onClick={() => setEditing((v) => !v)}>
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
                {editing ? tx("Done") : tx("Customize Cards")}
              </PhysicsButton>
            </>
          )
        }
      />

      {editing && (
        <div className="rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] p-4">
          <div className="text-xs font-medium text-[var(--ink-secondary)]">
            {tx("Toggle visible dashboard widgets")}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {activeWidgets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => toggleWidget(w.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  w.enabled
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[#FCF9EC]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
                }`}
              >
                {w.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {guided && (
        <FirstStock
          tenant={me.tenant}
          examples={profile.examples}
          products={products}
          warehouses={warehouses}
          reload={onReload}
          navigate={onNavigate}
        />
      )}
      {starting && !guided && (
        <div className="flex flex-wrap gap-4 text-sm">
          <button className="cursor-pointer underline" onClick={() => onNavigate("products")}>
            {tr("Add products", "পণ্য যোগ করুন")}
          </button>
          {enabled.has("ai_import") && (
            <button className="cursor-pointer underline" onClick={() => onNavigate("imports")}>
              {tr("Import a spreadsheet", "স্প্রেডশিট আপলোড করুন")}
            </button>
          )}
          <button className="cursor-pointer underline" onClick={() => onNavigate("settings")}>
            {tr(
              "Enable storage sites and inventory for guided entry",
              "নির্দেশনাসহ এন্ট্রির জন্য গুদাম ও মজুদ চালু করুন",
            )}
          </button>
        </div>
      )}

      {first && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-lavender)] p-5"
        >
          <div className="min-w-0 break-words">
            <h2 className="font-semibold">{tr("Opening stock recorded", "প্রারম্ভিক মজুদ সংরক্ষিত হয়েছে")}</h2>
            <p className="mt-1 text-sm">
              {first.sku} · {tr("On hand", "মজুদ")} {num(first.balance_after)}{" "}
              {products.find((p) => p.sku === first.sku)?.unit}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-medium">
            <button className="cursor-pointer underline" onClick={() => onNavigate("products")}>
              {tr("Add another product", "আরও পণ্য যোগ করুন")}
            </button>
            {enabled.has("inventory") && (
              <button className="cursor-pointer underline" onClick={() => onNavigate("inventory")}>
                {tr("View inventory", "মজুদ দেখুন")}
              </button>
            )}
          </div>
        </div>
      )}

      {isDepot(me.tenant.industry) && !starting && (
        <div className="flex flex-wrap gap-3 text-sm font-semibold">
          <button
            className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
            onClick={() => onNavigate("products")}
          >
            {tr("Add cement or rods", "সিমেন্ট বা রড যোগ করুন")}
          </button>
          {enabled.has("inventory") && (
            <button
              className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              onClick={() => onNavigate("inventory")}
            >
              {tr("Update stock", "মজুদ পরিবর্তন")}
            </button>
          )}
          {enabled.has("dispatch") && (
            <button
              className="cursor-pointer rounded-lg bg-[#4349af] px-4 py-3 text-white"
              onClick={() => onNavigate("reports")}
            >
              {tr("Record delivery", "ডেলিভারি লিখুন")}
            </button>
          )}
        </div>
      )}
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <CursorRevealCard
            key={card.id}
            dark={theme === "navy"}
            className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
          >
            <div className="text-xs text-[var(--ink-secondary)]">{card.label}</div>
            <div className="mt-2 break-words text-2xl font-semibold tabular-nums">{card.value}</div>
            <div className="mt-2 text-xs text-[var(--ink-muted)]">{card.meta}</div>
          </CursorRevealCard>
        ))}
      </div>

      {expandable && (
        <section
          id="stock-units"
          hidden={!unitsOpen}
          aria-label={unitTitle}
          className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
        >
          <h2 className="mb-3 text-sm font-semibold">{unitTitle}</h2>
          <dl className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-3 xl:grid-cols-5">
            {[...unitTotals]
              .sort((a, b) => a.unit.localeCompare(b.unit, lang))
              .map(({ unit, label, quantity }) => (
                <div
                  key={unit}
                  className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 border-t border-[var(--border)] py-2 text-sm [overflow-wrap:anywhere]"
                >
                  <dt className="text-[var(--ink-secondary)]">{label}</dt>
                  <dd className="font-semibold tabular-nums">{quantity}</dd>
                </div>
              ))}
          </dl>
        </section>
      )}

      {/* Main Chart + Watchlist */}
      <div className="grid gap-6 lg:grid-cols-12">
        {!starting && isEnabled("chart_movements") && (
          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">{tx("Recent Stock Movements")}</h2>
              {(enabled.has("dispatch") || enabled.has("reporting")) && (
                <button
                  type="button"
                  onClick={() => onNavigate("reports")}
                  className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {tx("View full report & memos")}
                </button>
              )}
            </div>

            {metrics.recent_movements.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--ink-muted)]">
                {tx(
                  "No stock movements yet. Receive a purchase order or approve an Excel import to populate the ledger.",
                )}
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                {metrics.recent_movements.slice(0, 7).map((mov) => {
                  const unit = units.get(mov.sku);
                  const maxAbsDelta = maxChange.get(unit || mov.sku) || 1;
                  const pct = Math.max(0, Math.round((Math.abs(mov.qty_delta) / maxAbsDelta) * 100));
                  const positive = mov.qty_delta >= 0;

                  return (
                    <div key={mov.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                      <div className="col-span-3 truncate font-mono">{mov.sku}</div>
                      <div className="col-span-5 h-5 rounded-md bg-[var(--surface-tint)] p-0.5">
                        <div
                          className="h-full rounded-sm transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: positive ? "#6061B6" : "#C9B5E0",
                          }}
                        />
                      </div>
                      <div className="col-span-4 text-right tabular-nums break-words">
                        {positive ? `+${num(mov.qty_delta)}` : num(mov.qty_delta)} {showUnit(unit, mov.qty_delta)}{" "}
                        ·{" "}
                        {mov.note === "Opening stock" ? tr("Opening stock", "প্রারম্ভিক মজুদ") : mov.movement_type}
                        <div className="text-[var(--ink-muted)]">
                          {tr("Balance", "ব্যালেন্স")} {num(mov.balance_after)} {showUnit(unit, mov.balance_after)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!starting && isEnabled("list_low_stock") && (
          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">{tx("Items Needing Reorder")}</h2>
              {enabled.has("procurement") && (
                <button
                  type="button"
                  onClick={() => onNavigate("procurement")}
                  className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {tx("Create Purchase Order")}
                </button>
              )}
            </div>

            {metrics.low_stock_items.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--ink-muted)]">
                {tx("All active SKUs are above reorder thresholds.")}
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[var(--border)]">
                {metrics.low_stock_items.map((item) => (
                  <div key={item.product_id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="font-mono text-[var(--ink-muted)]">{item.sku}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="font-medium text-[#B4232C]">
                        {num(item.on_hand)} {products.find((p) => p.id === item.product_id)?.unit}
                      </div>
                      <div className="text-[var(--ink-muted)]">
                        {tr(`min ${item.reorder_point}`, `সর্বনিম্ন ${num(item.reorder_point)}`)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
