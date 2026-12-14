"use client";

import React, { useState } from "react";
import { ArrowLeftRight, Clock, Download, Lock, PackageCheck, Pencil, Plus, Printer, Trash2, Truck } from "lucide-react";

import { apiFetch, downloadApiFile } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { PrintMemoModal, type PrintableMemoData } from "./PrintMemoModal";
import { SectionGuide } from "./SectionGuide";
import { getIndustryProfile } from "./industryProfiles";
import { useLang } from "./i18n";
import type {
  AuthMe,
  CustomerRow,
  DispatchRow,
  InventoryRow,
  ProductRow,
  PurchaseOrderRow,
  SupplierRow,
  TransferRow,
  WarehouseRow,
} from "./types";

export function ProcurementReceivingView({
  me,
  pos,
  suppliers,
  warehouses,
  products,
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  pos: PurchaseOrderRow[];
  suppliers: SupplierRow[];
  warehouses: WarehouseRow[];
  products: ProductRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const [supplierId, setSupplierId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("50");
  const [unitCost, setUnitCost] = useState("100");
  const [recvQtys, setRecvQtys] = useState<Record<string, number>>({});
  const [editingPo, setEditingPo] = useState<PurchaseOrderRow | null>(null);
  const [poNotes, setPoNotes] = useState("");
  const [poDate, setPoDate] = useState("");
  const [poReason, setPoReason] = useState("");
  const [printMemo, setPrintMemo] = useState<PrintableMemoData | null>(null);
  const [quickSupplierName, setQuickSupplierName] = useState("");
  const [quickWhCode, setQuickWhCode] = useState("");
  const [quickWhName, setQuickWhName] = useState("");
  const [quickBusy, setQuickBusy] = useState(false);

  const { lang, tx, tr, num, roleLabel, statusLabel } = useLang();
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const missingSetup = !suppliers.length || !warehouses.length || !products.length;
  const selectedProduct = products.find((p) => p.id === (productId || products[0]?.id));

  const corporate = Boolean(me?.tenant.corporate_mode);
  const rank = me?.user.hierarchy_rank ?? 20;
  const isRoot = Boolean(me?.user.is_root_admin);
  const canDeleteOrder = isRoot || (!corporate && ["owner", "admin", "manager"].includes(me?.user.role || "")) || (corporate && rank >= 60);

  async function quickAddMissing(e: React.FormEvent) {
    e.preventDefault();
    setQuickBusy(true);
    try {
      if (!suppliers.length && quickSupplierName.trim()) {
        const clean = quickSupplierName.trim();
        await apiFetch("/api/suppliers", {
          method: "POST",
          body: JSON.stringify({
            code: `SUP-${clean.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase() || "01"}`,
            name: clean,
            lead_time_days: 7,
          }),
        });
        setQuickSupplierName("");
      }
      if (!warehouses.length && quickWhCode.trim()) {
        await apiFetch("/api/warehouses", {
          method: "POST",
          body: JSON.stringify({
            code: quickWhCode.trim().toUpperCase(),
            name: (quickWhName || quickWhCode).trim(),
            city: "",
          }),
        });
        setQuickWhCode("");
        setQuickWhName("");
      }
      await onReload();
      onNotify("Missing setup details saved. You can now create your Purchase Order below.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not save quick setup item");
    } finally {
      setQuickBusy(false);
    }
  }

  async function createPO(e: React.FormEvent) {
    e.preventDefault();
    const sId = supplierId || suppliers[0]?.id;
    const wId = warehouseId || warehouses[0]?.id;
    const pId = productId || products[0]?.id;
    if (!sId || !wId || !pId) {
      onNotify("Create at least one supplier, warehouse, and product first.");
      return;
    }
    try {
      await apiFetch("/api/purchase-orders", {
        method: "POST",
        body: JSON.stringify({
          supplier_id: sId,
          warehouse_id: wId,
          items: [{ product_id: pId, ordered_qty: Number(qty), unit_cost: Number(unitCost) }],
        }),
      });
      await onReload();
      onNotify("Purchase order created.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create PO");
    }
  }

  async function receivePO(po: PurchaseOrderRow) {
    const lines = po.items
      .map((it) => ({
        po_item_id: it.id,
        quantity: recvQtys[it.id] ?? Math.max(0, it.ordered_qty - it.received_qty),
      }))
      .filter((l) => l.quantity > 0);
    if (!lines.length) return;
    try {
      await apiFetch(`/api/purchase-orders/${po.id}/receive`, {
        method: "POST",
        body: JSON.stringify({ lines }),
      });
      await onReload();
      onNotify(`Goods received for ${po.po_number}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Receiving failed");
    }
  }

  async function savePoEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPo) return;
    try {
      const res = await apiFetch<{ pending_approval?: boolean; message?: string }>(
        `/api/purchase-orders/${editingPo.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ expected_date: poDate, notes: poNotes, reason: poReason }),
        }
      );
      setEditingPo(null);
      await onReload();
      onNotify(res.pending_approval ? res.message || "PO edit queued for senior approval." : "Purchase order updated.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "PO update blocked");
    }
  }

  async function deletePo(id: string) {
    try {
      await apiFetch(`/api/purchase-orders/${id}`, { method: "DELETE" });
      await onReload();
      onNotify("Purchase order deleted.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete blocked");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{profile.guides.procurement.title}</h1>
        <p className="text-sm text-[var(--ink-secondary)]">{profile.guides.procurement.subtitle}</p>
      </div>

      <SectionGuide profile={profile} section="procurement" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      <PrintMemoModal memo={printMemo} onClose={() => setPrintMemo(null)} />

      {missingSetup && (
        <form onSubmit={quickAddMissing} className="rounded-[14px] border border-[#B4690E]/45 bg-[#B4690E]/8 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">
                {tx("Finish One Quick Step Before Creating Orders")}
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                {tr(
                  `Every order needs a ${profile.terms.supplierSingular}, a receiving ${profile.terms.warehouseSingular}, and an ${profile.terms.itemSingular}. Add any missing item right here or re-import your spreadsheet.`,
                  `প্রতিটি অর্ডারের জন্য ১টি ${profile.terms.supplierSingular}, ১টি ${profile.terms.warehouseSingular} এবং ১টি ${profile.terms.itemSingular} দরকার। নিচে সরাসরি যোগ করুন অথবা এক্সেল আপলোড করুন।`
                )}
              </p>
            </div>
            {onNavigate && (
              <div className="flex flex-wrap gap-2">
                {!suppliers.length && (
                  <button type="button" onClick={() => onNavigate("suppliers")} className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium cursor-pointer">
                    {profile.terms.supplierPlural}
                  </button>
                )}
                {!warehouses.length && (
                  <button type="button" onClick={() => onNavigate("warehouses")} className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium cursor-pointer">
                    {profile.terms.warehousePlural}
                  </button>
                )}
                {!products.length && (
                  <button type="button" onClick={() => onNavigate("products")} className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium cursor-pointer">
                    {profile.terms.itemPlural}
                  </button>
                )}
                <button type="button" onClick={() => onNavigate("imports")} className="rounded-lg bg-[#00105B] px-2.5 py-1 text-xs font-medium text-[#FCF9EC] cursor-pointer">
                  {tx("Upload Excel / CSV")}
                </button>
              </div>
            )}
          </div>

          {(!suppliers.length || !warehouses.length) && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
              {!suppliers.length && (
                <div>
                  <label className="mb-1 block text-xs font-medium">{tr(`Quick Add ${profile.terms.supplierSingular} Name`, `দ্রুত ${profile.terms.supplierSingular} যোগ করুন`)}</label>
                  <input
                    required
                    value={quickSupplierName}
                    onChange={(e) => setQuickSupplierName(e.target.value)}
                    placeholder={profile.examples.supplierName}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
                  />
                </div>
              )}
              {!warehouses.length && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tr("Quick Add Store Code", "গুদাম / স্টোর কোড")}</label>
                    <input
                      required
                      value={quickWhCode}
                      onChange={(e) => setQuickWhCode(e.target.value)}
                      placeholder={profile.examples.warehouseCode}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tr(`Quick Add ${profile.terms.warehouseSingular} Name`, `${profile.terms.warehouseSingular}-এর নাম`)}</label>
                    <input
                      value={quickWhName}
                      onChange={(e) => setQuickWhName(e.target.value)}
                      placeholder={profile.examples.warehouseName}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
              <PhysicsButton type="submit" disabled={quickBusy}>
                <Plus className="h-4 w-4" /> {quickBusy ? tr("Saving...", "সেভ হচ্ছে...") : tx("Save Missing Setup")}
              </PhysicsButton>
            </div>
          )}
        </form>
      )}

      <form onSubmit={createPO} className="grid gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-6 items-end">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">1. {profile.terms.supplierSingular}</label>
          <select value={supplierId || suppliers[0]?.id || ""} onChange={(e) => setSupplierId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
            {suppliers.length === 0 ? (
              <option value="">{tr(`No ${profile.terms.supplierPlural} yet`, `কোনো ${profile.terms.supplierSingular} নেই`)}</option>
            ) : (
              suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)
            )}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">2. {tr(`Receiving ${profile.terms.warehouseSingular}`, `গ্রহণকারী ${profile.terms.warehouseSingular}`)}</label>
          <select value={warehouseId || warehouses[0]?.id || ""} onChange={(e) => setWarehouseId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
            {warehouses.length === 0 ? (
              <option value="">{tr(`No ${profile.terms.warehousePlural} yet`, `কোনো ${profile.terms.warehouseSingular} নেই`)}</option>
            ) : (
              warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)
            )}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">3. {profile.terms.itemSingular}</label>
          <select value={productId || products[0]?.id || ""} onChange={(e) => setProductId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
            {products.length === 0 ? (
              <option value="">{tr("No items added yet", "এখনো কোনো পণ্য নেই")}</option>
            ) : (
              products.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>)
            )}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
            4. {tx("Order Quantity")} {selectedProduct?.unit ? `(${selectedProduct.unit})` : ""}
          </label>
          <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} placeholder={tx("Order Quantity")} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">5. {tx("Cost Per Unit")}</label>
          <input type="number" min="0" step="0.01" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder={tx("Cost Per Unit")} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <PhysicsButton type="submit" disabled={missingSetup}>{tx("Create Purchase Order")}</PhysicsButton>
      </form>

      {pos.length === 0 && (
        <div className="rounded-[14px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
          {tr(
            `No purchase orders created yet. Choose your ${profile.terms.supplierSingular}, ${profile.terms.warehouseSingular}, and ${profile.terms.itemSingular} above to create your first order.`,
            `এখনো কোনো ক্রয় আদেশ (অর্ডার) তৈরি হয়নি। উপরে ${profile.terms.supplierSingular}, ${profile.terms.warehouseSingular} ও ${profile.terms.itemSingular} বেছে অর্ডার দিন।`
          )}
        </div>
      )}

      <div className="space-y-4">
        {editingPo && (
          <form onSubmit={savePoEdit} className="rounded-[14px] border border-[var(--accent)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{tx("Edit")} {editingPo.po_number}</span>
              <button type="button" onClick={() => setEditingPo(null)} className="text-xs text-[var(--ink-muted)] cursor-pointer">{tx("Cancel")}</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input value={poDate} onChange={(e) => setPoDate(e.target.value)} placeholder={tr("Expected date (YYYY-MM-DD)", "সম্ভাব্য তারিখ (YYYY-MM-DD)")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              <input value={poNotes} onChange={(e) => setPoNotes(e.target.value)} placeholder={tr("PO notes", "অর্ডার নোট")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
              <input value={poReason} onChange={(e) => setPoReason(e.target.value)} placeholder={tr("Reason for change", "পরিবর্তনের কারণ")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <PhysicsButton type="submit">{corporate && rank < 40 && !isRoot ? tx("Submit Edit for Approval") : tx("Save PO Edit")}</PhysicsButton>
          </form>
        )}

        {pos.map((po) => {
          const canEditPo = !corporate || isRoot || rank >= 40 || po.created_by === me?.user.id;
          return (
          <div key={po.id} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <span className="font-mono text-xs text-[var(--accent)]">{po.po_number}</span>
                {po.approval_status === "pending_edit" && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#B4690E]/12 px-2 py-0.5 font-mono text-[10px] text-[#B4690E]">
                    <Clock className="h-3 w-3" /> {statusLabel("pending_edit")}
                  </span>
                )}
                <div className="text-sm font-medium">{po.supplier_name} → {po.warehouse_name}</div>
                <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {tx("Assigned By:")} <span className="font-medium text-[var(--ink-secondary)]">{po.issued_by_name || tr("Company Staff", "কোম্পানি কর্মী")}</span>
                  {po.issued_by_role ? ` (${roleLabel(po.issued_by_role)})` : ""}
                  {po.issued_by_phone ? ` · ${po.issued_by_phone}` : ""}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[var(--surface-tint)] px-2.5 py-1 font-mono text-xs uppercase">{statusLabel(po.status)}</span>
                <button
                  type="button"
                  onClick={() =>
                    setPrintMemo({
                      kind: "purchase",
                      number: po.po_number,
                      date: po.created_at,
                      companyName: me?.tenant.name || "ZUVVO Company Workspace",
                      companyIndustry: me?.tenant.industry || "Warehouse & Logistics",
                      warehouseName: po.warehouse_name,
                      counterpartyLabel: profile.terms.supplierSingular,
                      counterpartyName: po.supplier_name,
                      status: po.status,
                      approvalStatus: po.approval_status,
                      notes: po.notes,
                      issuedByName: po.issued_by_name || "Company Staff",
                      issuedByPhone: po.issued_by_phone || "",
                      issuedByRole: po.issued_by_role || "staff",
                      issuedByDepartment: po.issued_by_department || "",
                      items: po.items.map((it) => ({
                        sku: it.sku,
                        name: it.product_name,
                        quantity: it.ordered_qty,
                        unitCost: it.unit_cost,
                      })),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium hover:border-[var(--accent)] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-[var(--accent)]" /> {tx("Print Memo")}
                </button>
                {canEditPo ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPo(po);
                      setPoDate(po.expected_date || "");
                      setPoNotes(po.notes || "");
                      setPoReason("");
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-xs hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" /> {tx("Edit")}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]"><Lock className="h-3 w-3" /> {tx("Locked")}</span>
                )}
                {canDeleteOrder && (
                  <button type="button" onClick={() => deletePo(po.id)} className="p-1 text-[var(--ink-muted)] hover:text-[#B4232C] cursor-pointer" aria-label={`Delete ${po.po_number}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                {po.status !== "received" && (
                  <PhysicsButton variant="secondary" onClick={() => receivePO(po)}>
                    <PackageCheck className="h-4 w-4" /> {tx("Receive Goods")}
                  </PhysicsButton>
                )}
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {po.items.map((it) => {
                const remaining = Math.max(0, it.ordered_qty - it.received_qty);
                return (
                  <div key={it.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      <span className="font-mono">{it.sku}</span> · {it.product_name}
                    </span>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span>{tr(`Received ${it.received_qty} / ${it.ordered_qty}`, `গৃহীত ${num(it.received_qty)} / ${num(it.ordered_qty)}`)}</span>
                      {remaining > 0 && (
                        <input
                          type="number"
                          min="1"
                          max={remaining}
                          value={recvQtys[it.id] ?? remaining}
                          onChange={(e) => setRecvQtys({ ...recvQtys, [it.id]: Number(e.target.value) })}
                          className="w-20 rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-right"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}

export function InventoryTransfersView({
  me,
  inventory,
  transfers,
  products,
  warehouses,
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  inventory: InventoryRow[];
  transfers: TransferRow[];
  products: ProductRow[];
  warehouses: WarehouseRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const [adjProd, setAdjProd] = useState("");
  const [adjWh, setAdjWh] = useState("");
  const [adjDelta, setAdjDelta] = useState("10");
  const [trfProd, setTrfProd] = useState("");
  const [fromWh, setFromWh] = useState("");
  const [toWh, setToWh] = useState("");
  const [trfQty, setTrfQty] = useState("5");
  const { lang, tx, tr, num } = useLang();
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);

  async function adjustStock(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({
          product_id: adjProd || products[0]?.id,
          warehouse_id: adjWh || warehouses[0]?.id,
          qty_delta: Number(adjDelta),
          note: "Workspace cycle count adjustment",
        }),
      });
      await onReload();
      onNotify("Stock balance adjusted.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Adjustment failed");
    }
  }

  async function runTransfer(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/transfers", {
        method: "POST",
        body: JSON.stringify({
          product_id: trfProd || products[0]?.id,
          from_warehouse_id: fromWh || warehouses[0]?.id,
          to_warehouse_id: toWh || warehouses[1]?.id || warehouses[0]?.id,
          quantity: Number(trfQty),
        }),
      });
      await onReload();
      onNotify("Stock transfer recorded atomically.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Transfer failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{profile.guides.inventory.title}</h1>
        <p className="text-sm text-[var(--ink-secondary)]">{profile.guides.inventory.subtitle}</p>
      </div>

      <SectionGuide profile={profile} section="inventory" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={adjustStock} className="space-y-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-medium">{tx("Stock Count Adjustment (+ Add / - Deduct)")}</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{profile.terms.itemSingular}</label>
              <select value={adjProd || products[0]?.id || ""} onChange={(e) => setAdjProd(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {products.length === 0 ? <option value="">{tr("No items yet", "কোনো পণ্য নেই")}</option> : products.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{profile.terms.warehouseSingular}</label>
              <select value={adjWh || warehouses[0]?.id || ""} onChange={(e) => setAdjWh(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {warehouses.length === 0 ? <option value="">{tr("No sites yet", "কোনো গুদাম নেই")}</option> : warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Quantity Change")}</label>
              <input type="number" value={adjDelta} onChange={(e) => setAdjDelta(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <PhysicsButton type="submit" disabled={!products.length || !warehouses.length}>{tx("Apply Adjustment")}</PhysicsButton>
        </form>

        <form onSubmit={runTransfer} className="space-y-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-medium">{tr(`Move Stock Between ${profile.terms.warehousePlural}`, `${profile.terms.warehousePlural}-এর মধ্যে স্টক স্থানান্তর`)}</h2>
          <div className="grid gap-2 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{profile.terms.itemSingular}</label>
              <select value={trfProd || products[0]?.id || ""} onChange={(e) => setTrfProd(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {products.length === 0 ? <option value="">{tr("No items yet", "কোনো পণ্য নেই")}</option> : products.map((p) => <option key={p.id} value={p.id}>{p.sku}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("From Store")}</label>
              <select value={fromWh || warehouses[0]?.id || ""} onChange={(e) => setFromWh(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("To Store")}</label>
              <select value={toWh || warehouses[1]?.id || warehouses[0]?.id || ""} onChange={(e) => setToWh(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Quantity")}</label>
              <input type="number" min="1" value={trfQty} onChange={(e) => setTrfQty(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <PhysicsButton type="submit" disabled={warehouses.length < 2}>
            <ArrowLeftRight className="h-4 w-4" /> {tx("Transfer Stock")}
          </PhysicsButton>
        </form>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-xs text-[var(--ink-secondary)]">
              <th className="px-4 py-3 font-medium">{profile.terms.itemCodeLabel}</th>
              <th className="px-4 py-3 font-medium">{profile.terms.itemSingular}</th>
              <th className="px-4 py-3 font-medium">{profile.terms.warehouseSingular}</th>
              <th className="px-4 py-3 font-medium">{tx("Rack / Bin")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Available Quantity")}</th>
            </tr>
          </thead>
          <tbody>
            {inventory.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                  {tx("No stock balances yet. Upload a spreadsheet with quantities, apply a positive stock adjustment above, or receive a purchase order.")}
                </td>
              </tr>
            ) : (
              inventory.map((row) => (
                <tr key={row.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{row.sku}</td>
                  <td className="px-4 py-3 font-medium">{row.product_name}</td>
                  <td className="px-4 py-3 text-xs">{row.warehouse_code} · {row.warehouse_name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{row.location_code}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{num(row.quantity_on_hand)} {row.unit}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {transfers.length > 0 && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-medium">{tx("Recent Transfers")}</h2>
          <div className="mt-3 space-y-2 text-xs">
            {transfers.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between border-b border-[var(--border)] pb-2 last:border-0">
                <span><span className="font-mono">{t.transfer_number}</span> · {t.sku} ({t.from_warehouse} → {t.to_warehouse})</span>
                <span className="font-mono tabular-nums">{num(t.quantity)} {tr("units", "ইউনিট")}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DispatchReportsView({
  me,
  dispatches,
  warehouses,
  products,
  customers = [],
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  dispatches: DispatchRow[];
  warehouses: WarehouseRow[];
  products: ProductRow[];
  customers?: CustomerRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const [whId, setWhId] = useState("");
  const [prodId, setProdId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customer, setCustomer] = useState("");
  const [destination, setDestination] = useState("");
  const [qty, setQty] = useState("5");
  const [editingDisp, setEditingDisp] = useState<DispatchRow | null>(null);
  const [editDest, setEditDest] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editReason, setEditReason] = useState("");
  const [printMemo, setPrintMemo] = useState<PrintableMemoData | null>(null);

  const { lang, tx, tr, num, roleLabel, statusLabel } = useLang();
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const corporate = Boolean(me?.tenant.corporate_mode);
  const rank = me?.user.hierarchy_rank ?? 20;
  const isRoot = Boolean(me?.user.is_root_admin);
  const canDeleteOrder = isRoot || (!corporate && ["owner", "admin", "manager"].includes(me?.user.role || "")) || (corporate && rank >= 60);

  async function createDispatch(e: React.FormEvent) {
    e.preventDefault();
    const picked = customers.find((c) => c.id === customerId);
    try {
      await apiFetch("/api/dispatches", {
        method: "POST",
        body: JSON.stringify({
          warehouse_id: whId || warehouses[0]?.id,
          customer_id: customerId || null,
          customer_name: picked ? picked.name : customer,
          destination,
          items: [{ product_id: prodId || products[0]?.id, quantity: Number(qty) }],
        }),
      });
      setCustomerId("");
      setCustomer("");
      setDestination("");
      await onReload();
      onNotify("Dispatch recorded and stock deducted.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Dispatch failed");
    }
  }

  async function saveDispEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDisp) return;
    try {
      const res = await apiFetch<{ pending_approval?: boolean; message?: string }>(
        `/api/dispatches/${editingDisp.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ destination: editDest, notes: editNotes, reason: editReason }),
        }
      );
      setEditingDisp(null);
      await onReload();
      onNotify(res.pending_approval ? res.message || "Dispatch edit sent for senior approval." : "Dispatch order updated.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Dispatch edit blocked");
    }
  }

  async function deleteDispatch(id: string) {
    try {
      await apiFetch(`/api/dispatches/${id}`, { method: "DELETE" });
      await onReload();
      onNotify("Dispatch order deleted.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete blocked");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{profile.guides.reports.title}</h1>
          <p className="text-sm text-[var(--ink-secondary)]">{profile.guides.reports.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <PhysicsButton variant="ghost" onClick={() => downloadApiFile("/api/reports/export?format=csv", "zuvvo_inventory.csv")}>
            <Download className="h-4 w-4" /> {tx("Export CSV Spreadsheet")}
          </PhysicsButton>
          <PhysicsButton variant="secondary" onClick={() => downloadApiFile("/api/reports/export?format=xlsx", "zuvvo_inventory.xlsx")}>
            <Download className="h-4 w-4" /> {tx("Export Excel File")}
          </PhysicsButton>
        </div>
      </div>

      <SectionGuide profile={profile} section="reports" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      <PrintMemoModal memo={printMemo} onClose={() => setPrintMemo(null)} />

      <form onSubmit={createDispatch} className="grid gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-7 items-end">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">1. {tr(`From ${profile.terms.warehouseSingular}`, `যে ${profile.terms.warehouseSingular} থেকে`)}</label>
          <select value={whId || warehouses[0]?.id || ""} onChange={(e) => setWhId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
            {warehouses.length === 0 ? <option value="">{tr("No sites yet", "কোনো গুদাম নেই")}</option> : warehouses.map((w) => <option key={w.id} value={w.id}>{w.code}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">2. {profile.terms.itemSingular}</label>
          <select value={prodId || products[0]?.id || ""} onChange={(e) => setProdId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
            {products.length === 0 ? <option value="">{tr("No items yet", "কোনো পণ্য নেই")}</option> : products.map((p) => <option key={p.id} value={p.id}>{p.sku}</option>)}
          </select>
        </div>
        {customers.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">3. {tr(`Saved ${profile.terms.customerSingular}`, `সংরক্ষিত ${profile.terms.customerSingular}`)}</label>
            <select
              value={customerId}
              onChange={(e) => {
                const id = e.target.value;
                setCustomerId(id);
                const found = customers.find((c) => c.id === id);
                if (found) {
                  setCustomer(found.name);
                  if (!destination && found.address) setDestination(found.address);
                }
              }}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              <option value="">{tx("Enter New Manually")}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">{tr(`${profile.terms.customerSingular} Name`, `${profile.terms.customerSingular}-এর নাম`)}</label>
          <input required value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder={profile.examples.customerName} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">{tx("Delivery Destination")}</label>
          <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder={profile.examples.destination} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">{tx("Quantity")}</label>
          <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <PhysicsButton type="submit" disabled={!warehouses.length || !products.length}>
          <Truck className="h-4 w-4" /> {tx("Dispatch")}
        </PhysicsButton>
      </form>

      {editingDisp && (
        <form onSubmit={saveDispEdit} className="rounded-[14px] border border-[var(--accent)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">{tx("Edit")} {editingDisp.dispatch_number}</span>
            <button type="button" onClick={() => setEditingDisp(null)} className="text-xs text-[var(--ink-muted)] cursor-pointer">{tx("Cancel")}</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input value={editDest} onChange={(e) => setEditDest(e.target.value)} placeholder={tx("Delivery Destination")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder={tr("Notes", "নোট")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            <input value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder={tr("Reason for edit", "পরিবর্তনের কারণ")} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
          </div>
          <PhysicsButton type="submit">{corporate && rank < 40 && !isRoot ? tx("Submit for Senior Approval") : tx("Save Order Edit")}</PhysicsButton>
        </form>
      )}

      <div className="overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-xs text-[var(--ink-secondary)]">
              <th className="px-4 py-3 font-medium">{tx("Order Number")}</th>
              <th className="px-4 py-3 font-medium">{tx("Warehouse")}</th>
              <th className="px-4 py-3 font-medium">{tx("Customer & Delivery Address")}</th>
              <th className="px-4 py-3 font-medium">{tx("Items")}</th>
              <th className="px-4 py-3 font-medium">{tx("Assigned By (Contact)")}</th>
              <th className="px-4 py-3 font-medium">{tx("Status")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Actions & Print")}</th>
            </tr>
          </thead>
          <tbody>
            {dispatches.map((d) => {
              const canEditRow = !corporate || isRoot || rank >= 40 || d.created_by === me?.user.id;
              return (
                <tr key={d.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{d.dispatch_number}</td>
                  <td className="px-4 py-3 text-xs">{d.warehouse_name}</td>
                  <td className="px-4 py-3 text-sm">
                    <div>{d.customer_name}</div>
                    {d.destination && <div className="text-xs text-[var(--ink-muted)]">{d.destination}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{d.items.map((i) => `${i.sku}×${num(i.quantity)}`).join(", ")}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-[var(--ink)]">{d.issued_by_name || tr("Company Staff", "কোম্পানি কর্মী")}</div>
                    <div className="text-[var(--ink-muted)]">
                      {roleLabel(d.issued_by_role || "staff")}
                      {d.issued_by_phone ? ` · ${d.issued_by_phone}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs uppercase">
                    <span>{statusLabel(d.status)}</span>
                    {d.approval_status === "pending_edit" && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#B4690E]/12 px-1.5 py-0.5 text-[10px] text-[#B4690E]">
                        <Clock className="h-3 w-3" /> {statusLabel("pending_edit")}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPrintMemo({
                            kind: "dispatch",
                            number: d.dispatch_number,
                            date: d.created_at,
                            companyName: me?.tenant.name || "ZUVVO Company Workspace",
                            companyIndustry: me?.tenant.industry || "Warehouse & Logistics",
                            warehouseName: d.warehouse_name,
                            counterpartyLabel: profile.terms.customerSingular,
                            counterpartyName: d.customer_name,
                            destination: d.destination,
                            status: d.status,
                            approvalStatus: d.approval_status,
                            notes: d.notes,
                            issuedByName: d.issued_by_name || "Company Staff",
                            issuedByPhone: d.issued_by_phone || "",
                            issuedByRole: d.issued_by_role || "staff",
                            issuedByDepartment: d.issued_by_department || "",
                            items: d.items.map((it) => ({
                              sku: it.sku,
                              name: it.product_name,
                              quantity: it.quantity,
                            })),
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-medium hover:border-[var(--accent)] cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5 text-[var(--accent)]" /> {tx("Print Memo")}
                      </button>
                      {canEditRow ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDisp(d);
                            setEditDest(d.destination || "");
                            setEditNotes(d.notes || "");
                            setEditReason("");
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-xs hover:border-[var(--accent)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" /> {tx("Edit")}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]"><Lock className="h-3 w-3" /> {tx("Read-only")}</span>
                      )}
                      {canDeleteOrder && (
                        <button type="button" onClick={() => deleteDispatch(d.id)} className="p-1 text-[var(--ink-muted)] hover:text-[#B4232C] cursor-pointer" aria-label={`Delete ${d.dispatch_number}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
