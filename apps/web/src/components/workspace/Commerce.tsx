"use client";
import { useEffect, useRef, useState } from "react";
import { Barcode, Camera, Printer, Trash2, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useLang } from "./i18n";
import type { AuthMe, ProductRow, InventoryRow, WarehouseRow, CustomerRow } from "./types";

type Props = {
  me: AuthMe;
  products: ProductRow[];
  warehouses: WarehouseRow[];
  inventory: InventoryRow[];
  customers: CustomerRow[];
  reload: () => Promise<void>;
  navigate: (tab: string) => void;
};
type Item = { id: string; quantity: number; price: string };
type Receipt = {
  id: string;
  label: string;
  customer_name: string;
  lines: { name: string; sku: string; price: string; quantity: number }[];
  paid: number;
  amount: number;
  created_at: string;
  currency: string;
};
type Report = {
  revenue: number;
  costs: number;
  profit: number;
  expenses: number;
  outstanding: number;
  dues: { id: string; customer_name: string; due: number }[];
  recent: (Receipt & { kind: string; sale_id?: string })[];
};
type Detector = new () => { detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const currencies = ["BDT", "USD", "INR", "EUR", "GBP", "CAD", "AUD", "AED", "SAR", "PKR", "SGD", "MYR"];
const cents = (s: string | number) => Math.round(Number(s) * 100);
const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code" }).format(value);

function Scanner({ onRead, close }: { onRead: (code: string) => void; close: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const { tr } = useLang();
  const read = useRef(onRead);
  useEffect(() => {
    read.current = onRead;
  }, [onRead]);
  useEffect(() => {
    let stream: MediaStream | undefined,
      timer: number | undefined,
      stopped = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    async function start() {
      try {
        const DetectorClass = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector;
        if (!DetectorClass) throw Error();
        const detector = new DetectorClass();
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
        if (stopped || !video.current) {
          stop();
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        async function scan() {
          if (stopped || !video.current) return;
          try {
            const [result] = await detector.detect(video.current);
            if (stopped) return;
            if (result) {
              stop();
              read.current(result.rawValue);
              return;
            }
            timer = window.setTimeout(scan, 220);
          } catch {
            stop();
            setFailed(true);
          }
        }
        void scan();
      } catch {
        stop();
        if (!stopped) setFailed(true);
      }
    }
    void start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stop();
    };
  }, []);
  return (
    <div className="space-y-2">
      <button type="button" className="flex gap-2" onClick={close}>
        <X size={16} />
        {tr("Close scanner", "স্ক্যানার বন্ধ করুন")}
      </button>
      {failed ? (
        <p>
          {tr(
            "Camera scanning unavailable. Type the code or use a USB scanner.",
            "ক্যামেরা ব্যবহার করা যাচ্ছে না। কোড লিখুন বা ইউএসবি স্ক্যানার ব্যবহার করুন।",
          )}
        </p>
      ) : (
        <video className="max-h-52 rounded-xl" ref={video} muted playsInline />
      )}
    </div>
  );
}

export default function Commerce({ me, products, warehouses, inventory, customers, reload, navigate }: Props) {
  const { tr } = useLang();
  const { currency = "USD", product_fields = [] } = me.tenant;
  const owner = me.user.is_root_admin;
  const [mode, setMode] = useState("pos");
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState("");
  const [camera, setCamera] = useState(false);
  const [site, setSite] = useState(warehouses.find((w) => w.is_active)?.id || "");
  const [customer, setCustomer] = useState("");
  const [paid, setPaid] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  const [invoice, setInvoice] = useState("");
  const [retry, setRetry] = useState(0);
  const pending = useRef<{ key: string; id: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const fmt = (value: number) => money(value, currency);
  useEffect(() => {
    if (mode !== "accounts") return;
    let alive = true;
    setReport(undefined);
    apiFetch<Report>("/api/commerce/summary")
      .then((r) => {
        if (alive) setReport(r);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [mode, retry]);
  const balances = new Map<string, number>();
  for (const b of inventory)
    if (b.warehouse_id === site)
      balances.set(b.product_id, (balances.get(b.product_id) || 0) + b.quantity_on_hand - b.reserved_qty);
  const catalog = new Map(products.map((p) => [p.id, p]));
  const total = items.reduce((n, i) => n + cents(i.price) * i.quantity, 0);
  const paidNow = paid === "" ? total : cents(paid);
  const due = total - paidNow;
  const activeInvoice = report?.dues.find((d) => d.id === invoice);
  function add(p: ProductRow) {
    setError("");
    setStatus("");
    setReceipt(undefined);
    const item = items.find((i) => i.id === p.id);
    if ((item?.quantity || 0) >= (balances.get(p.id) || 0)) {
      setError(tr("No more units available at this site.", "এখানে আর মজুদ নেই।"));
      return;
    }
    setItems(
      item
        ? items.map((i) => (i.id === p.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...items, { id: p.id, quantity: 1, price: p.selling_price ? String(p.selling_price) : "" }],
    );
    setSearch("");
    input.current?.focus();
  }
  function scan(code: string) {
    setCamera(false);
    const matches = products.filter(
      (p) => p.sku === code.trim() || String(p.attributes?.barcode ?? "") === code.trim(),
    );
    if (!code.trim() || matches.length !== 1) {
      setSearch(code);
      setError(tr("Enter a unique SKU or barcode from the catalog.", "ক্যাটালগের সঠিক কোড লিখুন।"));
      return;
    }
    add(matches[0]);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>, path: string) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setError("");
    setStatus("");
    const customerName = customers.find((c) => c.id === customer)?.name || "";
    const lines = items.map((i) => ({ product_id: i.id, quantity: i.quantity, unit_price: i.price }));
    const body =
      path === "sales"
        ? { warehouse_id: site, customer_id: customer || null, lines, paid: (paidNow / 100).toFixed(2) }
        : path === "payments"
          ? { sale_id: invoice, amount: data.get("amount") }
          : path === "expenses"
            ? { amount: data.get("amount"), label: data.get("label") }
            : {
                currency: data.get("currency"),
                product_fields: String(data.get("fields"))
                  .split("\n")
                  .map((k) => k.trim())
                  .filter((k) => k && k.toLowerCase() !== "barcode"),
              };
    const key = JSON.stringify([path, currency, body]);
    if (pending.current && pending.current.key !== key) {
      setError(
        tr(
          "Resolve the previous request before changing it. Check the journal or retry the same entry.",
          "আগের অনুরোধের ফল যাচাই করুন।",
        ),
      );
      return;
    }
    const id = pending.current?.id || crypto.randomUUID();
    setBusy(true);
    setCamera(false);
    try {
      await apiFetch("/api/commerce/" + path, {
        method: path === "preferences" ? "PUT" : "POST",
        body: JSON.stringify({ id, currency, ...body }),
      });
      pending.current = null;
      if (path === "sales") {
        setReceipt({
          id,
          created_at: new Date().toISOString(),
          label: warehouses.find((w) => w.id === site)?.name || "",
          currency,
          customer_name: customerName,
          amount: total / 100,
          paid: paidNow / 100,
          lines: items.map((i) => ({
            sku: catalog.get(i.id)?.sku || "",
            name: catalog.get(i.id)?.name || "",
            quantity: i.quantity,
            price: i.price,
          })),
        });
        setItems([]);
        setPaid("");
        setCustomer("");
        setSearch("");
        await reload();
      } else if (path === "preferences") {
        await reload();
        setStatus(tr("Business settings saved.", "সেটিংস সংরক্ষিত হয়েছে।"));
      } else {
        form.reset();
        setInvoice("");
        setRetry((n) => n + 1);
        setStatus(tr("Entry recorded.", "এন্ট্রি সংরক্ষিত হয়েছে।"));
      }
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        pending.current = null;
        setError(
          err.status === 422 && err.message.startsWith("[")
            ? tr("Check the amounts and field names.", "পরিমাণ ও ফিল্ডের নাম যাচাই করুন।")
            : err.message,
        );
      } else {
        pending.current = { id, key };
        setError(
          tr(
            "Couldn’t confirm the result. Retry unchanged to avoid duplicates.",
            "নিশ্চিত করা যায়নি। একই তথ্য দিয়ে আবার চেষ্টা করুন।",
          ),
        );
      }
    } finally {
      setBusy(false);
    }
  }
  const enabled =
    items.length > 0 &&
    site &&
    due >= 0 &&
    (due === 0 || customer) &&
    items.every((i) => cents(i.price) > 0 && i.quantity > 0 && i.quantity <= (balances.get(i.id) || 0));
  return (
    <div className="commerce entry space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{tr("Sales & accounts", "বিক্রয় ও হিসাব")}</h1>
        <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--surface-tint)] p-1 text-sm">
          {[
            ["pos", tr("New sale", "বিক্রয়")],
            ["accounts", tr("Accounts", "হিসাব")],
            ["preferences", tr("Business settings", "ব্যবসার সেটিংস")],
          ]
            .filter(([key]) => key === "pos" || owner)
            .map(([key, title]) => (
              <button
                key={key}
                disabled={busy}
                aria-pressed={mode === key}
                className="rounded-lg px-3 py-2 aria-pressed:bg-[var(--surface)] aria-pressed:shadow-sm"
                onClick={() => {
                  setMode(key);
                  setCamera(false);
                  setError("");
                  setStatus("");
                  setReceipt(undefined);
                }}
              >
                {title}
              </button>
            ))}
        </div>
      </div>
      {error && (
        <div role="alert" className="rounded-xl border border-amber-500 p-4">
          {error}{" "}
          {mode === "accounts" && (
            <button
              className="underline"
              onClick={() => {
                setError("");
                setRetry((n) => n + 1);
              }}
            >
              {tr("Refresh", "রিফ্রেশ")}
            </button>
          )}
        </div>
      )}
      {status && <p role="status">{status}</p>}
      {receipt && (
        <section className="panel receipt">
          <div className="flex items-center justify-between gap-3">
            <h2>
              {me.tenant.name} · {tr("Sale receipt", "বিক্রয় রসিদ")}
            </h2>
            <button className="action" onClick={() => window.print()}>
              <Printer size={16} />
              {tr("Print", "প্রিন্ট")}
            </button>
          </div>
          <p className="break-all text-xs">
            {receipt.id} · {new Date(receipt.created_at).toLocaleString()} · {receipt.label} ·{" "}
            {receipt.customer_name || tr("Walk-in", "সাধারণ ক্রেতা")}
          </p>
          {receipt.lines.map((line) => (
            <div key={line.sku} className="flex justify-between gap-2">
              <span>
                {line.sku} · {line.name} × {line.quantity}
              </span>
              <span>{fmt((cents(line.price) * line.quantity) / 100)}</span>
            </div>
          ))}
          <b>
            {tr("Total", "মোট")} {fmt(receipt.amount)} · {tr("Paid at sale", "পরিশোধ")} {fmt(receipt.paid)} ·{" "}
            {tr("Due at sale", "বাকি")} {fmt(receipt.amount - receipt.paid)}
          </b>
        </section>
      )}
      {mode === "pos" && (
        <fieldset disabled={busy} className="grid min-w-0 gap-5 xl:grid-cols-[1.05fr_1fr]">
          <section className="panel">
            <label>
              {tr("Sell from", "বিক্রয় স্থান")}
              <select disabled={!!items.length} value={site} onChange={(e) => setSite(e.target.value)}>
                {warehouses
                  .filter((w) => w.is_active)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </label>
            {!site && (
              <button className="underline" onClick={() => navigate("dashboard")}>
                {tr("Set up storage and opening stock", "মজুদ সেট আপ করুন")}
              </button>
            )}
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                scan(search);
              }}
            >
              <label className="min-w-0 flex-1">
                {tr("Scan a barcode or search", "বারকোড স্ক্যান বা খুঁজুন")}
                <input
                  ref={input}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr("SKU, barcode or name", "কোড বা নাম")}
                />
              </label>
              <button className="action" aria-label="Add by barcode">
                <Barcode />
              </button>
              <button
                type="button"
                className="action"
                aria-label="Scan with camera"
                onClick={() => setCamera(!camera)}
              >
                <Camera />
              </button>
            </form>
            {camera && <Scanner onRead={scan} close={() => setCamera(false)} />}
            <div className="max-h-96 divide-y divide-[var(--border)] overflow-auto">
              {products
                .filter((p) =>
                  [p.sku, p.name, p.attributes?.barcode]
                    .join(" ")
                    .toLowerCase()
                    .includes(search.trim().toLowerCase()),
                )
                .slice(0, 60)
                .map((p) => (
                  <button
                    className="flex w-full items-center justify-between gap-2 py-3 text-left hover:bg-[var(--surface-tint)]"
                    key={p.id}
                    onClick={() => add(p)}
                  >
                    <span className="min-w-0 break-words">
                      {p.name}
                      <small className="block text-[var(--ink-muted)]">
                        {p.sku} · {balances.get(p.id) || 0} {p.unit}
                      </small>
                    </span>
                    <span className="text-sm">
                      {p.selling_price ? fmt(p.selling_price) : tr("Set price", "দাম দিন")} +
                    </span>
                  </button>
                ))}
            </div>
            <button className="text-sm underline" onClick={() => navigate("products")}>
              {tr("Open product catalog", "পণ্যের তালিকা")}
            </button>
          </section>
          <form className="panel" onSubmit={(e) => submit(e, "sales")}>
            <h2>
              {tr("Current sale", "বর্তমান বিল")} · {currency}
            </h2>
            {!items.length && (
              <p className="text-sm text-[var(--ink-secondary)]">
                {tr(
                  "Select a product or scan its code. Check your currency in Business settings before your first sale.",
                  "পণ্য বাছুন বা স্ক্যান করুন। প্রথম বিক্রয়ের আগে মুদ্রা যাচাই করুন।",
                )}
              </p>
            )}
            {items.map((i) => (
              <div key={i.id} className="space-y-2 border-b border-[var(--border)] pb-4">
                <div className="flex justify-between">
                  <b>{catalog.get(i.id)?.name}</b>
                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => setItems(items.filter((row) => row !== i))}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    {tr("Quantity", "পরিমাণ")}
                    <input
                      required
                      type="number"
                      min="1"
                      max={balances.get(i.id) || 0}
                      value={i.quantity || ""}
                      onChange={(e) =>
                        setItems(
                          items.map((row) => (row === i ? { ...row, quantity: Number(e.target.value) } : row)),
                        )
                      }
                    />
                  </label>
                  <label>
                    {tr("Unit price", "একক মূল্য")}
                    <input
                      type="number"
                      required
                      step="0.01"
                      min="0.01"
                      value={i.price}
                      onChange={(e) =>
                        setItems(items.map((row) => (row === i ? { ...row, price: e.target.value } : row)))
                      }
                    />
                  </label>
                </div>
              </div>
            ))}
            <label>
              {tr("Customer", "ক্রেতা")}
              <select value={customer} onChange={(e) => setCustomer(e.target.value)}>
                <option value="">{tr("Walk-in · full payment", "সাধারণ ক্রেতা · সম্পূর্ণ পরিশোধ")}</option>
                {customers
                  .filter((c) => c.approval_status === "approved")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.code}
                    </option>
                  ))}
              </select>
            </label>
            <div className="flex justify-between text-lg font-semibold">
              {tr("Total", "মোট")}
              <span>{fmt(total / 100)}</span>
            </div>
            <label>
              {tr("Paid now (blank for full payment)", "এখন পরিশোধ (পুরো টাকা হলে খালি রাখুন)")}
              <input
                type="number"
                step="0.01"
                min="0"
                max={total / 100}
                value={paid}
                placeholder={(total / 100).toFixed(2)}
                onChange={(e) => setPaid(e.target.value)}
              />
            </label>
            <div>
              {tr("Due", "বাকি")} · {fmt(due / 100)}{" "}
              {due > 0 && !customer && tr("Select a customer first.", "আগে ক্রেতা বাছুন।")}
            </div>
            <button className="action w-full" disabled={!enabled || busy}>
              {tr("Complete sale", "বিল সংরক্ষণ করুন")}
            </button>
          </form>
        </fieldset>
      )}
      {mode === "preferences" && (
        <form className="panel max-w-2xl" onSubmit={(e) => submit(e, "preferences")}>
          <h2>{tr("Business settings", "ব্যবসার সেটিংস")}</h2>
          <label>
            {tr("Company currency", "ব্যবসার মুদ্রা")}
            <select name="currency" defaultValue={currency}>
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <p>
            {tr(
              "This labels existing prices without converting them. Currency locks after the first sale or expense.",
              "দাম পরিবর্তন হবে না। প্রথম বিক্রয় বা খরচের পর মুদ্রা পরিবর্তন করা যাবে না।",
            )}
          </p>
          <label>
            {tr("Custom product fields · one per line", "পণ্যের নিজস্ব ফিল্ড · প্রতি লাইনে একটি")}
            <textarea
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3"
              name="fields"
              rows={5}
              defaultValue={product_fields.join("\n")}
              placeholder={"Batch\nSize\nMaterial"}
            />
          </label>
          <p>
            {tr(
              "Barcode is included. Add up to 12 more labels. They appear on new product forms. Saved values stay on existing products.",
              "সর্বোচ্চ ১২টি ফিল্ড নতুন পণ্যের ফর্মে দেখা যাবে। পুরোনো তথ্য থাকবে।",
            )}
          </p>
          <button disabled={busy} className="action">
            {tr("Save settings", "সেটিংস সংরক্ষণ করুন")}
          </button>
        </form>
      )}
      {mode === "accounts" &&
        (!report ? (
          !error && <p>{tr("Loading accounts…", "হিসাব লোড হচ্ছে…")}</p>
        ) : (
          <>
            <p className="text-sm">
              {tr(
                "All POS sales, including unpaid amounts. Profit subtracts item costs at sale and recorded expenses. Missing costs count as zero.",
                "বাকিসহ সব বিক্রয় থেকে পণ্যের ক্রয়মূল্য ও খরচ বাদ দিয়ে লাভ দেখানো হয়েছে। ক্রয়মূল্য না থাকলে শূন্য ধরা হয়।",
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {[
                [tr("Sales", "বিক্রয়"), report.revenue],
                [tr("Cost of sales", "ক্রয়মূল্য"), report.costs],
                [tr("Expenses", "খরচ"), report.expenses],
                [tr("Profit", "লাভ"), report.profit],
                [tr("Customer dues", "বাকি"), report.outstanding],
              ].map(([label, value]) => (
                <div key={label} className="panel">
                  <span className="text-sm">{label}</span>
                  <b className="block break-words text-lg tabular-nums">{fmt(Number(value))}</b>
                </div>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <form className="panel" onSubmit={(e) => submit(e, "expenses")}>
                <h2>{tr("Record expense", "খরচ লিখুন")}</h2>
                <label>
                  {tr("Description", "বিবরণ")}
                  <input
                    required
                    name="label"
                    maxLength={160}
                    placeholder={tr("Rent or transport", "ভাড়া বা পরিবহন")}
                  />
                </label>
                <label>
                  {tr("Expense amount", "খরচের পরিমাণ")}
                  <input required type="number" name="amount" step="0.01" min="0.01" />
                </label>
                <button className="action" disabled={busy}>
                  {tr("Save expense", "খরচ সংরক্ষণ করুন")}
                </button>
              </form>
              <form className="panel" onSubmit={(e) => submit(e, "payments")}>
                <h2>{tr("Collect payment", "বাকি আদায়")}</h2>
                {!report.dues.length ? (
                  <p>{tr("No unpaid invoices.", "কোনো বাকি নেই।")}</p>
                ) : (
                  <>
                    <label>
                      {tr("Unpaid invoice", "বাকি বিল")}
                      <select required value={invoice} onChange={(e) => setInvoice(e.target.value)}>
                        <option value="">{tr("Select an invoice", "বিল বাছুন")}</option>
                        {report.dues.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.customer_name} · {d.id.slice(0, 8)} · {fmt(d.due)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {tr("Payment amount", "আদায়ের পরিমাণ")}
                      <input
                        required
                        type="number"
                        name="amount"
                        key={invoice}
                        step="0.01"
                        min="0.01"
                        max={activeInvoice?.due}
                        defaultValue={activeInvoice?.due}
                      />
                    </label>
                    <button className="action" disabled={!activeInvoice || busy}>
                      {tr("Record payment", "আদায় সংরক্ষণ করুন")}
                    </button>
                  </>
                )}
              </form>
            </div>
            <section className="panel">
              <h2>{tr("Latest 50 transactions", "সর্বশেষ ৫০টি লেনদেন")}</h2>
              {!report.recent.length && <p>{tr("No transactions yet.", "এখনও লেনদেন হয়নি।")}</p>}
              {report.recent.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-sm"
                >
                  <div>
                    <b>
                      {row.kind === "sale"
                        ? tr("Sale", "বিক্রয়")
                        : row.kind === "expense"
                          ? tr("Expense", "খরচ")
                          : tr("Payment", "আদায়")}{" "}
                      · {row.customer_name || row.label}
                    </b>
                    <p>
                      {new Date(row.created_at).toLocaleString()} · {(row.sale_id || row.id).slice(0, 8)}
                    </p>
                  </div>
                  <span>{fmt(row.amount)}</span>
                  {row.kind === "sale" && (
                    <button
                      className="underline"
                      onClick={() => {
                        setReceipt(row);
                        window.scrollTo(0, 0);
                      }}
                    >
                      {tr("Receipt", "রসিদ")}
                    </button>
                  )}
                </div>
              ))}
            </section>
          </>
        ))}
    </div>
  );
}
