"use client";

import { useState } from "react";
import { ArrowRight, Check, FileSpreadsheet } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { MaterialPresets, isDepot, QuantityField, type Material } from "./Materials";
import { useLang } from "./i18n";
import type { IndustryProfile } from "./industryProfiles";
import type { AuthMe, ProductRow, WarehouseRow } from "./types";

const digits = (s: string) => s.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 0x09e6));

export function FirstStock({
  tenant,
  examples,
  products,
  warehouses,
  reload,
  navigate,
}: {
  tenant: AuthMe["tenant"];
  examples: IndustryProfile["examples"];
  products: ProductRow[];
  warehouses: WarehouseRow[];
  reload: () => Promise<void>;
  navigate: (tab: string) => void;
}) {
  const { tr, num } = useLang();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preset, setPreset] = useState<Material>();
  const [qty, setQty] = useState("");
  const [productId, setProductId] = useState("");
  const [siteId, setSiteId] = useState("");
  const sites = warehouses.filter((w) => w.is_active);
  const site = sites.find((w) => w.id === siteId) ?? sites[0];
  const product = products.find((p) => p.id === productId) ?? products[0];
  const step = !site ? 0 : !product ? 1 : 2;
  const labels = [
    tr("Storage site", "পণ্য রাখার স্থান"),
    tr("Product", "পণ্য"),
    tr("Opening stock", "প্রারম্ভিক মজুদ"),
  ];
  const actions = [
    tr("Save site", "স্থান সংরক্ষণ করুন"),
    tr("Save product", "পণ্য সংরক্ষণ করুন"),
    tr("Record stock", "মজুদ সংরক্ষণ করুন"),
  ];
  const hint = [
    tr(
      "Where do you keep your stock? A shop or storeroom counts as a site.",
      "পণ্য কোথায় রাখেন? দোকান বা স্টোররুমের নাম লিখুন।",
    ),
    tr(
      "Give the product a unique code. Set the minimum quantity that should trigger a reorder alert.",
      "পণ্যের জন্য আলাদা কোড দিন। মজুদ কত হলে আবার কিনতে হবে তা লিখুন।",
    ),
    tr(
      "Count the units already at this site. Recording them adds to your stock.",
      "এখানে যত ইউনিট আছে তা গুনে লিখুন। সংরক্ষণ করলে মজুদ বাড়বে।",
    ),
  ];
  const extraFields = [...(tenant.product_fields || []).filter((k) => k.toLowerCase() !== "barcode"), "barcode"];
  const quantity = Number(digits(qty));
  const validQty = Number.isInteger(quantity) && quantity > 0 && quantity <= 2147483647;

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    setError("");
    setBusy(true);
    try {
      let path: string;
      let payload;
      if (step === 0) {
        path = "/api/warehouses";
        payload = { name: read("name"), code: read("code") };
      } else if (step === 1) {
        path = "/api/products";
        payload = {
          name: read("name"),
          sku: read("code"),
          unit: read("unit"),
          category: read("category") || "General",
          reorder_point: Number(digits(read("min"))),
          attributes: Object.fromEntries(
            extraFields.map((key, i) => [key, read("attr" + i)]).filter(([, v]) => v),
          ),
          selling_price: Number(digits(read("sell"))),
          cost_price: Number(digits(read("cost"))),
        };
        if (payload.reorder_point > 2147483647 || payload.cost_price >= 1e10 || payload.selling_price >= 1e10) {
          setBusy(false);
          setError(tr("Enter a smaller minimum or cost.", "আরও ছোট সংখ্যা লিখুন।"));
          return;
        }
      } else {
        if (!validQty) {
          setBusy(false);
          return;
        }
        path = "/api/inventory/adjust";
        payload = { product_id: product.id, warehouse_id: site.id, qty_delta: quantity, note: "Opening stock" };
      }
      await apiFetch(path, { method: "POST", body: JSON.stringify(payload) });
    } catch (err) {
      if (err instanceof ApiError && err.status < 500 && err.status > 0) {
        setError(
          err.status === 409
            ? tr("That code is already in use. Choose another.", "কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে। অন্য কোড দিন।")
            : err.message,
        );
        setBusy(false);
        return;
      }
      setError(
        tr(
          "Save status unknown. Refresh and check your records before trying again.",
          "সংরক্ষণ হয়েছে কি না নিশ্চিত নয়। আবার চেষ্টা করার আগে রিফ্রেশ করে দেখুন।",
        ),
      );
      return;
    }
    await reload();
    window.scrollTo({ top: 0, behavior: "instant" });
    setBusy(false);
  }

  return (
    <section className="entry overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm lg:grid lg:grid-cols-[32%_1fr]">
      <div className="stock-hero p-4 sm:p-6 text-white">
        <h2 className="text-xl font-semibold">{tr("Your first stock entry", "মজুদের প্রথম এন্ট্রি")}</h2>
        <ol className="mt-3 space-y-1 lg:mt-5 lg:space-y-3">
          {labels.map((label, i) => (
            <li
              key={i}
              aria-current={i === step ? "step" : undefined}
              className={`flex items-center gap-3 text-sm ${i > step ? "text-indigo-200" : "text-white"}`}
            >
              <span
                className={`grid size-7 place-items-center rounded-full border border-white/40 ${i === step ? "bg-white text-[#08164f]" : ""}`}
              >
                {i < step ? <Check size={15} /> : num(i + 1)}
              </span>
              <span className="min-w-0 truncate">{i < step ? (i === 0 ? site.name : product.name) : label}</span>
            </li>
          ))}
        </ol>
        {tenant.enabled_modules.includes("ai_import") && (
          <button
            type="button"
            disabled={busy}
            onClick={() => navigate("imports")}
            className="mt-3 flex items-center gap-2 border-t border-white/25 pt-3 lg:mt-6 text-left text-sm hover:underline"
          >
            <FileSpreadsheet size={17} />
            {tr("Import Excel or CSV instead", "অথবা এক্সেল বা CSV আপলোড করুন")}
          </button>
        )}
      </div>
      <form key={step} onSubmit={save} className="min-w-0 p-6">
        <h3 className="text-lg font-semibold" aria-live="polite">
          {labels[step]}
        </h3>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">{hint[step]}</p>
        <fieldset disabled={busy} className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
          {step < 2 ? (
            <>
              {step === 1 && isDepot(tenant.industry) && <MaterialPresets choose={setPreset} />}
              <label>
                {step === 0 ? tr("Site name", "স্থানের নাম") : tr("Product name", "পণ্যের নাম")}
                <input
                  required
                  pattern=".*\S.*"
                  name="name"
                  key={preset?.sku}
                  defaultValue={preset?.name}
                  maxLength={step === 0 ? 160 : 200}
                  placeholder={step === 0 ? examples.warehouseName : examples.productName}
                />
              </label>
              <label>
                {step === 0 ? tr("Site code", "স্থানের কোড") : tr("Product code (SKU)", "পণ্য কোড (SKU)")}
                <input
                  required
                  pattern=".*\S.*"
                  name="code"
                  key={preset?.sku}
                  defaultValue={preset?.sku}
                  maxLength={step === 0 ? 40 : 80}
                  placeholder={step === 0 ? examples.warehouseCode : examples.sku}
                />
              </label>
              {step === 1 && (
                <>
                  <label>
                    {tr("Unit", "একক")}
                    <input
                      required
                      name="unit"
                      maxLength={32}
                      pattern=".*\S.*"
                      key={preset?.sku}
                      defaultValue={preset?.unit || examples.unit}
                    />
                  </label>
                  <label>
                    {tr("Selling price", "বিক্রয় মূল্য")} ({tenant.currency || "USD"})
                    <input name="sell" inputMode="decimal" pattern="[0-9০-৯]+([.][0-9০-৯]{1,2})?" />
                  </label>
                  {extraFields.map((key, i) => (
                    <label key={key}>
                      {key === "barcode" ? tr("Barcode (optional)", "বারকোড (ঐচ্ছিক)") : key}
                      <input name={"attr" + i} />
                    </label>
                  ))}
                  <label>
                    {tr("Category (optional)", "বিভাগ (ঐচ্ছিক)")}
                    <input
                      name="category"
                      key={preset?.sku}
                      defaultValue={preset?.category}
                      maxLength={100}
                      placeholder={examples.category}
                    />
                  </label>
                  <label>
                    {tr("Reorder at or below", "পুনরায় অর্ডারের সীমা")}
                    <input name="min" required inputMode="numeric" pattern="[0-9০-৯]+" defaultValue="0" />
                  </label>
                  <label>
                    {tr("Cost per unit (optional)", "একক প্রতি খরচ (ঐচ্ছিক)")}
                    <input name="cost" inputMode="decimal" pattern="[0-9০-৯]+([.][0-9০-৯]+)?" placeholder="0.00" />
                  </label>
                </>
              )}
            </>
          ) : (
            <>
              <label>
                {labels[0]}
                <select value={site.id} onChange={(e) => setSiteId(e.target.value)}>
                  {sites.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} · {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {labels[1]}
                <select
                  value={product.id}
                  onChange={(e) => {
                    setQty("");
                    setProductId(e.target.value);
                  }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} · {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <QuantityField key={product.id} unit={product.unit} value={qty} change={setQty} />
              <p role="status" className="self-end rounded-lg bg-[var(--surface-tint)] p-3 text-sm">
                {validQty ? (
                  <>
                    <b>
                      0 → {num(quantity)} {product.unit}
                    </b>
                    <br />
                    {quantity <= product.reorder_point
                      ? tr("Low stock", "মজুদ কম")
                      : tr("Above minimum", "ন্যূনতম সীমার উপরে")}{" "}
                    · {tr("Minimum", "সীমা")} {num(product.reorder_point)}
                  </>
                ) : (
                  tr("Enter a positive whole number.", "শূন্যের চেয়ে বড় পূর্ণসংখ্যা লিখুন।")
                )}
              </p>
            </>
          )}
        </fieldset>
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium">
            {error}{" "}
            {busy && (
              <button type="button" className="underline" onClick={() => window.location.reload()}>
                {tr("Refresh", "রিফ্রেশ")}
              </button>
            )}
          </p>
        )}
        <button
          disabled={busy || (step === 2 && !validQty)}
          className="mt-5 flex items-center gap-2 rounded-lg bg-[#4349af] px-5 py-3 text-sm font-semibold text-white hover:bg-[#363895]"
        >
          {busy && !error ? tr("Saving…", "সংরক্ষণ হচ্ছে…") : actions[step]}
          <ArrowRight size={16} />
        </button>
      </form>
    </section>
  );
}
