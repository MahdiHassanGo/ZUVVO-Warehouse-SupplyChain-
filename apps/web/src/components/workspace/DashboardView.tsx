"use client";

import React, { useState } from "react";
import { SlidersHorizontal, Sparkles } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { PhysicsButton, CursorRevealCard } from "@/components/motion/effects";
import { SectionPageHeader } from "./SectionGuide";
import { getIndustryProfile } from "./industryProfiles";
import { useLang } from "./i18n";
import type {
  AuthMe,
  DashboardMetrics,
  ProductRow,
  WidgetConfig,
} from "./types";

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
  metrics,
  products = [],
  widgets,
  theme,
  onSaveConfig,
  onReload,
  onNavigate,
  onNotify,
}: {
  me?: AuthMe;
  metrics: DashboardMetrics | null;
  products?: ProductRow[];
  widgets: WidgetConfig[];
  theme: "cream" | "navy";
  onSaveConfig: (next: WidgetConfig[]) => Promise<void>;
  onReload?: () => Promise<void>;
  onNavigate: (tab: string) => void;
  onNotify: (msg: string) => void;
}) {
  const { lang, tx, tr, num } = useLang();
  const activeWidgets = widgets.length ? widgets : DEFAULT_WIDGETS;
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-[14px] border border-[var(--border)] bg-[var(--surface)]" />
        ))}
      </div>
    );
  }

  const kpiCards = [
    {
      id: "kpi_skus",
      label: profile.terms.itemPlural,
      value: num(metrics.kpis.total_skus.toLocaleString()),
      meta: tr(
        `${metrics.kpis.total_warehouses} ${profile.terms.warehousePlural.toLowerCase()} active`,
        `${num(metrics.kpis.total_warehouses)}টি ${profile.terms.warehousePlural} চালু আছে`
      ),
    },
    {
      id: "kpi_stock",
      label: tx("Total Available Stock Units"),
      value: num(metrics.kpis.total_units.toLocaleString()),
      meta: tr(
        `Estimated value $${metrics.kpis.inventory_value.toLocaleString()}`,
        `আনুমানিক মূল্য $${num(metrics.kpis.inventory_value.toLocaleString())}`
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
        `${num(metrics.kpis.total_dispatches)}টি ${profile.terms.customerSingular} ডেলিভারি রেকর্ড হয়েছে`
      ),
    },
  ].filter((c) => isEnabled(c.id));

  const maxAbsDelta = Math.max(1, ...metrics.recent_movements.map((m) => Math.abs(m.qty_delta)));

  return (
    <div className="space-y-6">
      <SectionPageHeader
        profile={profile}
        section="dashboard"
        onReload={onReload}
        onNotify={onNotify}
        onNavigate={onNavigate}
        actions={
          <>
            <PhysicsButton variant="ghost" onClick={applyAiRecommendation} disabled={aiBusy}>
              <Sparkles className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
              {aiBusy ? tx("Analyzing...") : tx("AI Tailor Layout")}
            </PhysicsButton>
            <PhysicsButton variant="ghost" onClick={() => setEditing((v) => !v)}>
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
              {editing ? tx("Done") : tx("Customize Cards")}
            </PhysicsButton>
          </>
        }
      />

      {editing && (
        <div className="rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] p-4">
          <div className="text-xs font-medium text-[var(--ink-secondary)]">{tx("Toggle visible dashboard widgets")}</div>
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

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <CursorRevealCard
            key={card.id}
            dark={theme === "navy"}
            className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="text-xs text-[var(--ink-secondary)]">{card.label}</div>
            <div className="mt-2 font-mono text-3xl font-medium tabular-nums">{card.value}</div>
            <div className="mt-2 text-xs text-[var(--ink-muted)]">{card.meta}</div>
          </CursorRevealCard>
        ))}
      </div>

      {/* Main Chart + Watchlist */}
      <div className="grid gap-6 lg:grid-cols-12">
        {isEnabled("chart_movements") && (
          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">{tx("Recent Stock Movements")}</h2>
              <button
                type="button"
                onClick={() => onNavigate("reports")}
                className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {tx("View full report & memos")}
              </button>
            </div>

            {metrics.recent_movements.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--ink-muted)]">
                {tx("No stock movements yet. Receive a purchase order or approve an Excel import to populate the ledger.")}
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                {metrics.recent_movements.slice(0, 7).map((mov) => {
                  const pct = Math.max(10, Math.round((Math.abs(mov.qty_delta) / maxAbsDelta) * 100));
                  const positive = mov.qty_delta >= 0;
                  return (
                    <div key={mov.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                      <div className="col-span-3 truncate font-mono">{mov.sku}</div>
                      <div className="col-span-6 h-5 rounded-md bg-[var(--surface-tint)] p-0.5">
                        <div
                          className="h-full rounded-sm transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: positive ? "#6061B6" : "#C9B5E0",
                          }}
                        />
                      </div>
                      <div className="col-span-3 text-right font-mono tabular-nums">
                        {positive ? `+${num(mov.qty_delta)}` : num(mov.qty_delta)} · {mov.movement_type}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isEnabled("list_low_stock") && (
          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">{tx("Items Needing Reorder")}</h2>
              <button
                type="button"
                onClick={() => onNavigate("procurement")}
                className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {tx("Create Purchase Order")}
              </button>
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
                      <div className="font-medium text-[#B4232C]">{tr(`${item.on_hand} on hand`, `${num(item.on_hand)} মজুদ`)}</div>
                      <div className="text-[var(--ink-muted)]">{tr(`min ${item.reorder_point}`, `সর্বনিম্ন ${num(item.reorder_point)}`)}</div>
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
