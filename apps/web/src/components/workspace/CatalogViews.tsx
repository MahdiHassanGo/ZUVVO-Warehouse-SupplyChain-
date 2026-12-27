"use client";

import React, { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { SectionPageHeader } from "./SectionGuide";
import { formatAttributeEntries, getIndustryProfile } from "./industryProfiles";
import { MaterialPresets,isDepot } from "./Materials";
import { useLang } from "./i18n";
import type { AuthMe, ProductRow, SupplierRow, WarehouseRow } from "./types";

export function ProductsView({
  me,
  products,
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  products: ProductRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const { lang, tx, tr, num } = useLang();
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const [query, setQuery] = useState("");
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState(profile.examples.category);
  const [unit, setUnit] = useState(profile.examples.unit);
  const [reorderPoint, setReorderPoint] = useState("20");
  const extraFields = ["barcode", ...(me?.tenant.product_fields||[]).filter(k=>k.toLowerCase()!=="barcode")];
  const [sell,setSell]=useState("");
  const [costPrice, setCostPrice] = useState("0");
  const [saving, setSaving] = useState(false);

  const filtered = products.filter(
    (p) =>
      p.sku.toLowerCase().includes(query.toLowerCase()) || String(p.attributes?.barcode||"").includes(query) ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const form=e.currentTarget as HTMLFormElement;
    const fields=new FormData(form);
    setSaving(true);
    try {
      await apiFetch("/api/products", {
        method: "POST",
        body: JSON.stringify({
          sku,
          name,
          category,
          unit,
          reorder_point: Number(reorderPoint) || 0,
          cost_price: Number(costPrice) || 0,
          selling_price: Number(sell),
          attributes:Object.fromEntries(extraFields.map((key,i)=>[key,String(fields.get("attr"+i)||"").trim()]).filter(([,v])=>v)),
        }),
      });
      form.reset();setSell("");
      setSku("");
      setName("");
      await onReload();
      onNotify(tr("Product saved. Add its quantity in inventory.","পণ্য সংরক্ষিত হয়েছে। মজুদে পরিমাণ যোগ করুন।"));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/api/products/${id}`, { method: "DELETE" });
      await onReload();
      onNotify("Product deleted.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Cannot delete referenced product");
    }
  }

  return (
    <div className="space-y-6">
      <SectionPageHeader
        profile={profile}
        section="products"
        onReload={onReload}
        onNotify={onNotify}
        onNavigate={onNavigate}
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(`Search ${profile.terms.itemCodeLabel.toLowerCase()} or name`, `${profile.terms.itemCodeLabel} বা নাম দিয়ে খুঁজুন`)}
              className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-sm"
            />
          </div>
        }
      />

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-8 items-end"
      >
        {isDepot(me?.tenant.industry)&&<MaterialPresets choose={item=>{
          setSku(item.sku);setName(item.name);setCategory(item.category);setUnit(item.unit);setCostPrice("");setSell("");setReorderPoint("0");
        }}/>}
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{profile.terms.itemCodeLabel}</label>
          <input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder={profile.examples.sku} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tr(`${profile.terms.itemSingular} Name`, `${profile.terms.itemSingular}-এর নাম`)}</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={profile.examples.productName} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Category")}</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder={profile.terms.categoryPlaceholder} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Unit")}</label>
          <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={profile.terms.unitPlaceholder} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Minimum Alert")}</label>
          <input type="number" min="0" value={reorderPoint} onChange={(e) => setReorderPoint(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Cost Price")}</label>
          <input type="number" min="0" step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <label className="grid gap-1 text-xs">{tr("Selling price","বিক্রয় মূল্য")} ({me?.tenant.currency||"USD"})
          <input type="number" min="0" step="0.01" value={sell} onChange={e=>setSell(e.target.value)} className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"/>
        </label>
        {extraFields.map((key,i)=><label key={key} className="grid gap-1 text-xs sm:col-span-2">{key==="barcode"?tr("Barcode (optional)","বারকোড (ঐচ্ছিক)"):key}<input name={"attr"+i} className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"/></label>)}
        <PhysicsButton type="submit" disabled={saving}>
          <Plus className="h-4 w-4" /> {tx("Add Item")}
        </PhysicsButton>
      </form>

      {isDepot(me?.tenant.industry)&&products.length>0&&me?.tenant.enabled_modules.includes("inventory")&&<button className="cursor-pointer text-sm font-semibold text-[var(--accent)] underline" onClick={()=>onNavigate?.("inventory")}>{tr("Enter stock for a material","পণ্যের মজুদ লিখুন")}</button>}
      <div className="overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-xs text-[var(--ink-secondary)]">
              <th className="px-4 py-3 font-medium">{profile.terms.itemCodeLabel}</th>
              <th className="px-4 py-3 font-medium">{profile.terms.itemSingular}</th>
              <th className="px-4 py-3 font-medium">{tx("Category")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Available Stock")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Minimum Level")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Unit Cost")}</th>
              <th className="px-4 py-3 font-medium">{tx("Sector & Sheet Details")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Remove")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                  {tx("No items found. Add an item above or upload an Excel/CSV spreadsheet.")}
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const attrs = formatAttributeEntries(p.attributes);
                return (
                <tr key={p.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">{p.category}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{num(p.total_stock)} {p.unit}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{num(p.reorder_point)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{me?.tenant.currency||"USD"} {num(p.cost_price.toFixed(2))}</td>
                  <td className="px-4 py-3 text-xs">
                    {attrs.length === 0 ? (
                      <span className="text-[var(--ink-muted)]">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {attrs.slice(0, 5).map((entry) => (
                          <span
                            key={`${p.id}-${entry.label}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[11px]"
                          >
                            <span className="text-[var(--ink-muted)]">{entry.label}:</span>
                            <span className="font-medium text-[var(--ink)]">{entry.value}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      aria-label={`Delete ${p.sku}`}
                      className="rounded p-1.5 text-[var(--ink-muted)] hover:text-[#B4232C] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WarehousesView({
  me,
  products = [],
  warehouses,
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  products?: ProductRow[];
  warehouses: WarehouseRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const { lang, tx, tr } = useLang();
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [locWhId, setLocWhId] = useState("");
  const [locCode, setLocCode] = useState("");
  const [zone, setZone] = useState("A");
  const [aisle, setAisle] = useState("01");
  const [bin, setBin] = useState("01");

  async function createWarehouse(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/warehouses", {
        method: "POST",
        body: JSON.stringify({ code, name, city }),
      });
      setCode("");
      setName("");
      setCity("");
      await onReload();
      onNotify("Warehouse created.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create warehouse");
    }
  }

  async function createLocation(e: React.FormEvent) {
    e.preventDefault();
    const target = locWhId || warehouses[0]?.id;
    if (!target) return;
    try {
      await apiFetch(`/api/warehouses/${target}/locations`, {
        method: "POST",
        body: JSON.stringify({ code: locCode, zone, aisle, bin }),
      });
      setLocCode("");
      await onReload();
      onNotify("Rack location added.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to add location");
    }
  }

  return (
    <div className="space-y-6">
      <SectionPageHeader profile={profile} section="warehouses" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={createWarehouse} className="space-y-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-medium">{tr(`Add ${profile.terms.warehouseSingular}`, `নতুন ${profile.terms.warehouseSingular} যোগ করুন`)}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Short Code")}</label>
              <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder={profile.examples.warehouseCode} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Site Name")}</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={profile.examples.warehouseName} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("City / Area")}</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={profile.examples.city} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
          </div>
          <PhysicsButton type="submit">{tr(`Create ${profile.terms.warehouseSingular}`, `${profile.terms.warehouseSingular} তৈরি করুন`)}</PhysicsButton>
        </form>

        <form onSubmit={createLocation} className="space-y-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-medium">{tx("Add Rack / Shelf / Bay Location")}</h2>
          <div className="grid gap-3 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{profile.terms.warehouseSingular}</label>
              <select value={locWhId || warehouses[0]?.id || ""} onChange={(e) => setLocWhId(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm">
                {warehouses.length === 0 ? <option value="">{tr("Create site first", "আগে একটি গুদাম যোগ করুন")}</option> : warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.code} · {w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Rack Code")}</label>
              <input required value={locCode} onChange={(e) => setLocCode(e.target.value)} placeholder={profile.examples.rackCode} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Zone")}</label>
              <input value={zone} onChange={(e) => setZone(e.target.value)} placeholder="Zone" className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Aisle-Bin")}</label>
              <input value={`${aisle}-${bin}`} onChange={(e) => { const [a, b] = e.target.value.split("-"); setAisle(a || "01"); setBin(b || "01"); }} placeholder="01-01" className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <PhysicsButton type="submit" disabled={!warehouses.length}>{tx("Add Rack Location")}</PhysicsButton>
        </form>
      </div>

      {warehouses.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
          {tx("No storage sites created yet. Add one above or approve an Excel/CSV upload that includes a Warehouse column.")}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {warehouses.map((w) => (
            <div key={w.id} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs text-[var(--accent)]">{w.code}</span>
                  <h3 className="text-base font-medium">{w.name}</h3>
                </div>
                <span className="text-xs text-[var(--ink-muted)]">{w.city || tr("Active", "সক্রিয়")}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {w.locations.length === 0 ? (
                  <span className="text-xs text-[var(--ink-muted)]">{tx("No rack bins configured yet.")}</span>
                ) : (
                  w.locations.map((loc) => (
                    <span key={loc.id} className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-xs">
                      {loc.code} ({tx("Zone")} {loc.zone})
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SuppliersView({
  me,
  products = [],
  suppliers,
  onReload,
  onNotify,
  onNavigate,
}: {
  me?: AuthMe;
  products?: ProductRow[];
  suppliers: SupplierRow[];
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const { lang, tx, tr, num } = useLang();
  const profile = getIndustryProfile(me?.tenant.industry, products, lang);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [leadDays, setLeadDays] = useState("7");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/suppliers", {
        method: "POST",
        body: JSON.stringify({
          code,
          name,
          email,
          phone,
          lead_time_days: Number(leadDays) || 7,
        }),
      });
      setCode("");
      setName("");
      setEmail("");
      setPhone("");
      await onReload();
      onNotify("Supplier saved.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to save supplier");
    }
  }

  return (
    <div className="space-y-6">
      <SectionPageHeader profile={profile} section="suppliers" onReload={onReload} onNotify={onNotify} onNavigate={onNavigate} />

      <form onSubmit={handleCreate} className="grid gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-7 items-end">
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Vendor Code")}</label>
          <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder={profile.examples.supplierCode} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tr(`${profile.terms.supplierSingular} Name`, `${profile.terms.supplierSingular}-এর নাম`)}</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={profile.examples.supplierName} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Phone")}</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880..." className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Email")}</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="orders@vendor.com" className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--ink-secondary)]">{tx("Lead Time (Days)")}</label>
          <input type="number" min="0" value={leadDays} onChange={(e) => setLeadDays(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
        </div>
        <PhysicsButton type="submit">{tr(`Add ${profile.terms.supplierSingular}`, `${profile.terms.supplierSingular} যোগ করুন`)}</PhysicsButton>
      </form>

      <div className="overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-tint)] text-xs text-[var(--ink-secondary)]">
              <th className="px-4 py-3 font-medium">{tx("Vendor Code")}</th>
              <th className="px-4 py-3 font-medium">{profile.terms.supplierSingular}</th>
              <th className="px-4 py-3 font-medium">{tx("Email")}</th>
              <th className="px-4 py-3 font-medium">{tx("Phone")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Lead Time")}</th>
              <th className="px-4 py-3 text-right font-medium">{tx("Reliability")}</th>
            </tr>
          </thead>
          <tbody>
            {suppliers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                  {tr(
                    `No suppliers added yet. Add your first ${profile.terms.supplierSingular.toLowerCase()} above or upload a spreadsheet containing a Vendor / Mill column.`,
                    `এখনো কোনো সাপ্লায়ার যোগ হয়নি। উপরে আপনার প্রথম ${profile.terms.supplierSingular} যোগ করুন বা মিল/ভেন্ডর কলামসহ এক্সেল আপলোড করুন।`
                  )}
                </td>
              </tr>
            ) : (
              suppliers.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{s.code}</td>
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3 text-xs">{s.email || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.phone || "—"}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{num(s.lead_time_days)} {tr("days", "দিন")}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{num(Math.round(s.reliability_score * 100))}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
