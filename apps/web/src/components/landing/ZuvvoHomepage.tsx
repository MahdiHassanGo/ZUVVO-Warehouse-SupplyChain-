"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {motion,useReducedMotion} from "motion/react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  FileSpreadsheet,
  RotateCcw,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
  Warehouse,
  X,
} from "lucide-react";

import { ZuvvoLogo } from "@/components/ui/ZuvvoLogo";
import { clearStoredTokens, getStoredTokens } from "@/lib/api";
import {
  ClipReveal,
  CursorRevealCard,
  PhysicsButton,
  Tilt3DCard,
} from "@/components/motion/effects";

const EXCEL_DEMOS = {
  mixed: {
    label: "Mixed Bangla & English",
    sheetName: "Dhaka_Stock_2026.xlsx",
    detectedHeader: "Row 2 (Title row 1 skipped automatically)",
    rawHeaders: ["এসকেইউ", "পণ্যের নাম", "Category", "পরিমাণ", "দাম", "গুদাম", "Batch"],
    rawRows: [
      ["DH-101", "Thermal Barcode Label Roll", "Packaging", "১২০", "680", "DHK-01", "B-2026A"],
      ["BN-204", "অর্গানিক চা ৫০০ গ্রাম", "Grocery", "১৫০", "450", "DHK-01", "B-2026B"],
      ["DH-109", "Handheld RFID Scanner", "Hardware", "১৫", "19200", "CTG-02", "B-2026C"],
    ],
    mapped: [
      { source: "এসকেইউ", target: "Product SKU", rule: "Trim & uppercase" },
      { source: "পণ্যের নাম", target: "Product Name", rule: "Bengali text preserved" },
      { source: "Category", target: "Category", rule: "Direct category match" },
      { source: "পরিমাণ", target: "Stock Quantity", rule: "Bangla digits (১২০ → 120)" },
      { source: "দাম", target: "Selling Price", rule: "Numeric parse" },
      { source: "গুদাম", target: "Warehouse Site", rule: "Match or add warehouse" },
      { source: "Batch", target: "Custom Field: Batch", rule: "Preserved on item record" },
    ],
  },
  bangla: {
    label: "Bangla Ledger",
    sheetName: "মজুদ_তালিকা.xlsx",
    detectedHeader: "Row 1",
    rawHeaders: ["পণ্য কোড", "সামগ্রী", "ধরন", "মজুদ", "ক্রয়মূল্য", "ইউনিট"],
    rawRows: [
      ["RM-01", "প্যাকেজিং কার্টন (বড়)", "প্যাকেজিং", "৪৫০", "৬৫", "পিস"],
      ["RM-02", "স্ট্রেচ র‍্যাপ ফিল্ম", "প্যাকেজিং", "৮০", "৩২০", "রোল"],
      ["RM-03", "সেফটি গ্লাভস", "নিরাপত্তা", "২০০", "৯৫", "জোড়া"],
    ],
    mapped: [
      { source: "পণ্য কোড", target: "Product SKU", rule: "Unique SKU identifier" },
      { source: "সামগ্রী", target: "Product Name", rule: "Product title" },
      { source: "ধরন", target: "Category", rule: "Category lookup" },
      { source: "মজুদ", target: "Stock Quantity", rule: "Bangla digits (৪৫০ → 450)" },
      { source: "ক্রয়মূল্য", target: "Cost Price", rule: "Bangla digits (৬৫ → 65)" },
      { source: "ইউনিট", target: "Unit", rule: "Unit label" },
    ],
  },
  suppliers: {
    label: "Supplier Directory",
    sheetName: "vendors_q4.csv",
    detectedHeader: "Row 1",
    rawHeaders: ["Supplier Code", "সরবরাহকারী", "ইমেইল", "মোবাইল", "Lead Time"],
    rawRows: [
      ["SUP-12", "Padma Packaging Ltd", "orders@padma.bd", "+8801711002233", "5"],
      ["SUP-19", "Meghna Industrial Co", "sales@meghna.bd", "+8801819445566", "12"],
    ],
    mapped: [
      { source: "Supplier Code", target: "Supplier Code", rule: "Unique vendor code" },
      { source: "সরবরাহকারী", target: "Supplier Name", rule: "Vendor display name" },
      { source: "ইমেইল", target: "Email Address", rule: "Email format verified" },
      { source: "মোবাইল", target: "Contact Number", rule: "Phone preserved" },
      { source: "Lead Time", target: "Lead Time (Days)", rule: "Whole-day estimate" },
    ],
  },
} as const;

const CORE_FEATURES = [
  {
    title: "Modular Feature Activation",
    body: "Enable only the operational modules each company needs — from basic stock control to full procurement and AI imports.",
    tag: "FLEXIBLE SETUP",
    icon: Layers,
  },
  {
    title: "Verified Stock Ledger",
    body: "Every receipt, stock adjustment, inter-warehouse transfer, and dispatch is recorded in real time with complete audit history.",
    tag: "LIVE LEDGER",
    icon: Database,
  },
  {
    title: "Multi-Warehouse Stock Control",
    body: "Track warehouses, storage zones, and rack locations across multiple sites with automated stock checks that prevent overselling.",
    tag: "MULTI-SITE",
    icon: Warehouse,
  },
  {
    title: "Procurement to Receiving",
    body: "Issue purchase orders, receive partial or full deliveries directly into stock, and print verified order memos.",
    tag: "PO WORKFLOW",
    icon: PackageCheck,
  },
  {
    title: "Bangla & English AI Import",
    body: "Upload messy Excel or CSV sheets with Bengali or English headers, inspect suggested mappings, and approve before saving.",
    tag: "GUIDED IMPORT",
    icon: FileSpreadsheet,
  },
  {
    title: "Workspace Isolation & Approvals",
    body: "Private company workspaces paired with encrypted file storage, role-based staff approvals, and two-factor sign-in.",
    tag: "ENTERPRISE SECURITY",
    icon: ShieldCheck,
  },
];

const DASHBOARD_SAMPLE = {
  dhaka: {
    name: "Dhaka Central (DHK-01)",
    skus: "1,284",
    units: "48,920",
    lowStock: "14",
    bars: [62, 74, 58, 86, 92, 68, 79],
    rows: [
      { sku: "DH-101", name: "Thermal Barcode Label Roll", bin: "A-01-04", qty: "1,240", status: "Healthy" },
      { sku: "BN-204", name: "অর্গানিক চা ৫০০ গ্রাম", bin: "B-03-02", qty: "18", status: "Low Stock" },
      { sku: "DH-109", name: "Handheld RFID Scanner", bin: "C-02-01", qty: "42", status: "Healthy" },
    ],
  },
  ctg: {
    name: "Chattogram Port (CTG-02)",
    skus: "640",
    units: "21,310",
    lowStock: "6",
    bars: [44, 52, 69, 64, 71, 82, 55],
    rows: [
      { sku: "CT-410", name: "Corrugated Export Pallet", bin: "P-04-01", qty: "310", status: "Healthy" },
      { sku: "CT-418", name: "Moisture Barrier Liner", bin: "P-01-07", qty: "12", status: "Low Stock" },
      { sku: "DH-109", name: "Handheld RFID Scanner", bin: "S-01-02", qty: "15", status: "Healthy" },
    ],
  },
};

export function ZuvvoHomepage() {

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      const { access, refresh } = getStoredTokens();
      setIsLoggedIn(Boolean(access || refresh));
    };
    syncAuth();
    window.addEventListener("storage", syncAuth);
    return () => window.removeEventListener("storage", syncAuth);
  }, []);

  function handleLogout() {
    clearStoredTokens();
    setIsLoggedIn(false);
    setMobileOpen(false);
  }
  const reduced=useReducedMotion();
  const [sent,setSent]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [run,setRun]=useState(0);
  const [excelTab, setExcelTab] = useState<keyof typeof EXCEL_DEMOS>("mixed");
  const [excelView, setExcelView] = useState<"before" | "after">("after");
  const [previewHub, setPreviewHub] = useState<"dhaka" | "ctg">("dhaka");
  const demo = EXCEL_DEMOS[excelTab];
  const hub = DASHBOARD_SAMPLE[previewHub];

  return (
    <div className="min-h-screen bg-[#FCF9EC] text-[#00105B]">
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#00105B]/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link href="/" className="focus-visible:rounded-md">
            <ZuvvoLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#00105B]/80 lg:flex" aria-label="Primary">
            <a href="#product" className="hover:text-[#00105B] transition-colors">Product</a>
            <a href="#features" className="hover:text-[#00105B] transition-colors">Features</a>
            <a href="#ai-excel" className="hover:text-[#00105B] transition-colors">Spreadsheet import</a>
            <a href="#how-it-works" className="hover:text-[#00105B] transition-colors">How It Works</a>
            <a href="#security" className="hover:text-[#00105B] transition-colors">Security</a>
            <a href="#dashboard-showcase" className="hover:text-[#00105B] transition-colors">Demo</a>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {isLoggedIn ? (
              <>
                <Link href="/app">
                  <PhysicsButton variant="primary" magnetic>
                    <LayoutDashboard className="h-4 w-4" strokeWidth={1.5} /> Dashboard
                  </PhysicsButton>
                </Link>
                <PhysicsButton
                  variant="ghost"
                  onClick={handleLogout}
                  className="border-[#00105B]/20 text-[#00105B] hover:bg-[#00105B]/6"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} /> Logout
                </PhysicsButton>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-[#00105B]/80 hover:text-[#00105B] transition-colors px-2 py-1.5"
                >
                  Login
                </Link>
                <Link href="/register">
                  <PhysicsButton variant="primary" magnetic>
                    Get Started <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </PhysicsButton>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#00105B]/15 text-[#00105B] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#00105B]/10 bg-[#FCF9EC] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium">
              <a href="#product" onClick={() => setMobileOpen(false)} className="py-1.5">Product</a>
              <a href="#features" onClick={() => setMobileOpen(false)} className="py-1.5">Features</a>
              <a href="#ai-excel" onClick={() => setMobileOpen(false)} className="py-1.5">Spreadsheet import</a>
              <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="py-1.5">How It Works</a>
              <a href="#security" onClick={() => setMobileOpen(false)} className="py-1.5">Security</a>
              <a href="#dashboard-showcase" onClick={() => setMobileOpen(false)} className="py-1.5">Demo</a>
              <div className="mt-2 flex items-center gap-3 border-t border-[#00105B]/10 pt-3">
                {isLoggedIn ? (
                  <>
                    <Link href="/app" onClick={() => setMobileOpen(false)} className="flex-1">
                      <PhysicsButton variant="primary" className="w-full">
                        <LayoutDashboard className="h-4 w-4" strokeWidth={1.5} /> Dashboard
                      </PhysicsButton>
                    </Link>
                    <PhysicsButton
                      variant="ghost"
                      onClick={handleLogout}
                      className="border-[#00105B]/20 text-[#00105B]"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={1.5} /> Logout
                    </PhysicsButton>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="px-3 py-2 text-sm font-medium">Login</Link>
                    <Link href="/register" className="flex-1">
                      <PhysicsButton variant="primary" className="w-full">Get Started</PhysicsButton>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <section className="yard-hero overflow-hidden text-white">
        <div className="mx-auto grid max-w-[1360px] items-center gap-4 px-5 py-7 sm:py-12 sm:px-10 lg:grid-cols-[.86fr_1.14fr] lg:py-16 xl:px-14">
          <div className="relative z-10">
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[.16em] text-[#80f0d5]"><span className="h-px w-8 bg-current"/> STOCK &amp; DELIVERY</p>
            <h1 className="mt-4 sm:mt-6 text-[clamp(2.8rem,5.35vw,4.95rem)] font-semibold leading-[1.035] tracking-[-.058em]">From your yard<br/>to the <span className="text-[#80f0d5]">job site.</span></h1>
            <p className="mt-4 sm:mt-6 max-w-md text-base leading-7 text-[#d6def6] sm:text-lg sm:leading-8">Track every bag, kilo and box. Record deliveries, print memos and see what’s left across your shops and warehouses.</p>
            <div className="mt-5 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold">
              <Link href={isLoggedIn ? "/app" : "/register"} className="inline-flex items-center gap-2 sm:gap-3 rounded-xl bg-[#83f1d8] px-3 sm:px-5 py-4 text-[#081644] transition-colors hover:bg-white">
                {isLoggedIn ? "Open dashboard" : "Set up my business"} <ArrowRight size={17}/>
              </Link>
              <a href="#ai-excel" className="inline-flex items-center gap-2 hover:underline"><FileSpreadsheet size={17}/> Preview import</a>
            </div>
            <p className="mt-4 sm:mt-6 text-xs sm:text-sm text-[#b9c7e5]">English &amp; বাংলা · Start by hand or import Excel</p>
          </div>
          <div id="dashboard-showcase" className="relative min-w-0">
            <div className="relative aspect-[1152/880] drop-shadow-[0_24px_24px_rgba(0,5,27,.32)]">
              <Image src="/depot.webp" alt={sent?"ZUVVO depot after dispatch":"A ZUVVO depot with a truck carrying 20 cement bags beside bundled steel rods"} fill priority unoptimized className={loaded&&sent?"invisible":""}/>
              {sent&&<Image key={run} src={reduced?"/depot-empty.webp":"/dispatch.webp?run="+run} alt="" fill unoptimized loading="eager" onLoad={()=>setLoaded(true)} onError={()=>setLoaded(false)} className={loaded?"":"invisible"}/>}
              <div className="absolute left-0 top-[17%] rounded-xl bg-white px-3 py-2 text-xs font-medium text-[#0a2046] shadow-xl sm:px-4 sm:py-3 sm:text-sm">
                <div className="flex items-center gap-2"><span className={`size-2 rounded-full ${sent?"bg-amber-500":"bg-emerald-500"}`}/> Cement · 50 kg</div>
                <motion.div key={String(sent)} initial={reduced?false:{y:4}} animate={{y:0}} className="mt-1 text-base font-bold tabular-nums sm:text-xl">{sent?"100":"120"} bags</motion.div>
              </div>
            </div>
            <div className="relative mx-auto mt-2 flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/20 bg-[#122957]/95 p-3 shadow-xl sm:px-5">
              <div aria-live="polite">
                <p className="text-[11px] uppercase tracking-[.12em] text-[#adbfdf]">Delivery demo</p>
                <p className="mt-1 text-sm font-medium">{sent?"20 sent · 100 left":"20 bags ready to go"}</p>
              </div>
              <button type="button" onClick={()=>{setLoaded(false);setRun(n=>n+1);setSent(!sent)}} className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-3 text-sm font-semibold text-[#101e5e] hover:bg-[#d5fff5]">
                {sent?<RotateCcw size={17}/>:<Truck size={18}/>}{sent?"Reset demo":"Send truck"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="product" className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-16 sm:px-10 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#475499]">Stock by location</p>
          <h2 className="mt-4 text-4xl font-semibold tracking-tight">What’s running low?</h2>
          <p className="mt-4 max-w-sm leading-7 text-[#344463]">Switch between two sample warehouses to compare stock levels and see which items need a reorder.</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#00105b]/10 bg-white shadow-sm">
            <div className="rounded-[14px] bg-white p-4 text-[#111d50] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold"><LayoutDashboard size={17}/> Stock overview</div>
                <span className="text-xs text-slate-600">Sample data</span>
              </div>
              <div className="mt-5 flex gap-1 rounded-lg bg-[#f1f3fa] p-1">
                {(["dhaka","ctg"] as const).map(key => (
                  <button key={key} aria-pressed={previewHub===key} onClick={()=>setPreviewHub(key)}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-1 py-2 text-xs font-medium text-slate-600 aria-pressed:bg-white aria-pressed:text-[#383faa] aria-pressed:shadow-sm">
                    <Warehouse size={15} className="hidden sm:block"/>{DASHBOARD_SAMPLE[key].name.split(" (")[0]}
                  </button>
                ))}
              </div>
              <div aria-live="polite" className="my-5 grid grid-cols-3 divide-x divide-slate-200 text-xs text-slate-600">
                {[[ "In stock", hub.units ],["Products",hub.skus],["Low stock",hub.lowStock]].map(([label,value],i)=>(
                  <div key={label} className="pl-3 first:pl-0 sm:pl-6">{label}<strong className={`mt-1 block text-xl font-semibold tabular-nums sm:text-3xl ${i===2?"text-amber-700":"text-[#111d50]"}`}>{value}</strong></div>
                ))}
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-4 text-xs font-semibold">Units moved<span className="font-normal text-slate-600">Sample week</span></div>
              <div className="my-4 flex gap-2 sm:gap-4">
                {hub.bars.map((value,i)=>(
                  <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1 text-[11px] tabular-nums text-slate-600">
                    {value}<div style={{height:value*.85}} className="w-full max-w-11 rounded-t-md bg-[#a9b3fa] transition-[height] group-last:bg-[#5254c4]"/>
                    {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]}
                  </div>
                ))}
              </div>
              {hub.rows.map(row=>(
                <div key={row.sku} className="flex items-center gap-3 border-t border-slate-100 py-2.5 text-xs last:pb-0">
                  <span className="hidden font-mono text-slate-500 sm:block">{row.sku}</span>
                  <span className="flex-1">{row.name}</span><b>{row.qty}</b>
                  <span className={`w-19 rounded-md py-1 text-center text-[11px] font-medium ${row.status==="Healthy"?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-800"}`}>{row.status}</span>
                </div>
              ))}
            </div>
          </div>
      </section>

      {/* 4. AI-Powered Data Understanding */}
      <section id="ai-excel" className="border-y border-[#00105B]/10 bg-[#F4EFE0]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#6061B6]">AI-powered Excel &amp; CSV understanding</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Check your spreadsheet before importing.
              </h2>
              <p className="mt-3 text-base text-[#00105B]/75">
                Preview how Bangla and English columns match your catalog. Approve the rows before they change your stock.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(Object.keys(EXCEL_DEMOS) as Array<keyof typeof EXCEL_DEMOS>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setExcelTab(key)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    excelTab === key
                      ? "bg-[#00105B] text-[#FCF9EC]"
                      : "border border-[#00105B]/15 bg-white text-[#00105B] hover:border-[#6061B6]"
                  }`}
                >
                  {EXCEL_DEMOS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-[18px] border border-[#00105B]/14 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#00105B]/10 pb-4">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="h-5 w-5 text-[#6061B6]" strokeWidth={1.5} />
                <div>
                  <div className="font-mono text-sm font-medium">{demo.sheetName}</div>
                  <div className="text-xs text-[#00105B]/65">Header detected: {demo.detectedHeader}</div>
                </div>
              </div>

              <div className="inline-flex rounded-lg border border-[#00105B]/15 bg-[#FCF9EC] p-1">
                <button
                  type="button"
                  onClick={() => setExcelView("before")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    excelView === "before" ? "bg-[#00105B] text-[#FCF9EC]" : "text-[#00105B]/75"
                  }`}
                >
                  Before (Raw Sheet)
                </button>
                <button
                  type="button"
                  onClick={() => setExcelView("after")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    excelView === "after" ? "bg-[#6061B6] text-[#FCF9EC]" : "text-[#00105B]/75"
                  }`}
                >
                  After (Mapped &amp; Validated)
                </button>
              </div>
            </div>

            {excelView === "before" ? (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#00105B]/12 text-xs text-[#00105B]/70">
                      {demo.rawHeaders.map((h) => (
                        <th key={h} className="px-3 py-2.5 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {demo.rawRows.map((row, idx) => (
                      <tr key={idx} className="border-b border-[#00105B]/8 last:border-0">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2.5 font-mono text-xs tabular-nums">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {demo.mapped.map((m) => (
                  <div
                    key={m.source}
                    className="rounded-xl border border-[#00105B]/12 bg-[#FCF9EC]/75 p-4"
                  >
                    <div className="flex items-center justify-between text-xs text-[#00105B]/65">
                      <span>Source header</span>
                      <span className="rounded bg-[#C9B5E0]/45 px-1.5 py-0.5 font-mono text-[11px] text-[#00105B]">
                        92% conf
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium">{m.source}</div>
                    <div className="mt-2 flex items-center gap-1.5 font-mono text-xs text-[#6061B6]">
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>{m.target}</span>
                    </div>
                    <div className="mt-1.5 text-xs text-[#00105B]/70">{m.rule}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Warehouse Management Features (3D Hover Tilt + Cursor Reveal) */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <ClipReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#6061B6]">Core platform capabilities</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Engineered for real warehouse accountability
            </h2>
          </div>
        </ClipReveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {CORE_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <ClipReveal key={feat.title} delay={idx * 0.05}>
                <Tilt3DCard className="h-full">
                  <CursorRevealCard className="h-full rounded-[16px] border border-[#00105B]/12 bg-white p-6 shadow-xs transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#C9B5E0]/35 text-[#00105B]">
                        <Icon className="h-5 w-5" strokeWidth={1.5} />
                      </div>
                      <span className="font-mono text-[11px] text-[#6061B6]">{feat.tag}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-medium">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#00105B]/72">{feat.body}</p>
                  </CursorRevealCard>
                </Tilt3DCard>
              </ClipReveal>
            );
          })}
        </div>
      </section>

      {/* 6. AI Intelligence Section (MVP vs Roadmap clearly separated) */}
      <section className="bg-[#00105B] py-20 text-[#FCF9EC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#C9B5E0]">Operational intelligence</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Practical AI inside clear operational guardrails
            </h2>
            <p className="mt-3 text-base text-[#FCF9EC]/75">
              Understand complex spreadsheets, query live warehouse stock in Bangla or English, and review prioritized reorder recommendations with human approval on every step.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-[16px] border border-[#C9B5E0]/30 bg-[#071A6E] p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#C9B5E0]">AVAILABLE TODAY</span>
                <Sparkles className="h-4 w-4 text-[#C9B5E0]" strokeWidth={1.5} />
              </div>
              <ul className="mt-5 space-y-3 text-sm text-[#FCF9EC]/90">
                {[
                  "Bangla, English & mixed-language Excel header mapping",
                  "Duplicate & missing-value data quality diagnostics",
                  "Company module & dashboard widget recommendations",
                  "Rule-grounded reorder threshold & critical SKU alerts",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C9B5E0]" strokeWidth={1.75} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[16px] border border-[#FCF9EC]/14 bg-[#00105B]/70 p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#FCF9EC]/65">UPCOMING CAPABILITIES</span>
                <span className="font-mono text-[11px] text-[#C9B5E0]">ROADMAP</span>
              </div>
              <ul className="mt-5 space-y-3 text-sm text-[#FCF9EC]/75">
                {[
                  "Time-series ML demand forecasting across seasonal cycles",
                  "Automated supplier delivery delay & lead-time prediction",
                  "Multi-warehouse stock allocation optimization",
                  "Barcode / QR mobile scanner workflows & ERP sync",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6061B6]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Security and Privacy Section */}
      <section id="security" className="border-y border-[#00105B]/10 bg-[#F4EFE0]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#6061B6]">Security &amp; tenant isolation</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Strict company isolation enforced at the database layer
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Dedicated Company Isolation",
                desc: "Every company workspace operates inside strictly isolated database boundaries so business records are never shared across accounts.",
              },
              {
                title: "Encrypted File & Key Protection",
                desc: "Uploaded spreadsheets, confidential fields, and sign-in secrets are protected using dedicated per-company encryption keys.",
              },
              {
                title: "Role Hierarchy & Two-Factor Auth",
                desc: "Granular permissions across Owner, HR, IT, Manager, and Staff roles paired with authenticator-app 2FA and senior edit approvals.",
              },
              {
                title: "Private Cloud File Vault",
                desc: "Uploaded Excel and CSV files are encrypted and stored in private cloud storage buckets inaccessible from public endpoints.",
              },
              {
                title: "Tamper-Evident Audit History",
                desc: "Every stock movement, purchase approval, and printed dispatch memo maintains a permanent record with verified staff attribution.",
              },
              {
                title: "Minimized AI Data Exposure",
                desc: "AI sheet analysis sees only column headers and up to three sample rows for mapping — keeping full files inside your private workspace.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-[14px] border border-[#00105B]/12 bg-white p-5">
                <Lock className="h-4 w-4 text-[#6061B6]" strokeWidth={1.5} />
                <h3 className="mt-3 text-base font-medium">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-[#00105B]/72">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs text-[#6061B6]">Guided onboarding</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            How to record your first stock count
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Name your business, choose your industry and select the tools you need.",
            "Add a storage site and a product, or upload your existing Excel or CSV file.",
            "Enter your count or approve the import. Check the balance and reorder alerts on your dashboard.",
          ].map((step, i) => (
            <div
              key={step}
              className="rounded-[14px] border border-[#00105B]/12 bg-white p-5"
            >
              <span className="font-mono text-xs text-[#6061B6]">STEP 0{i + 1}</span>
              <p className="mt-2 text-base font-medium leading-6">{step}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Final Call to Action + Contact */}
      <section id="contact" className="mx-auto max-w-7xl px-4 pb-20 sm:px-8">
        <div className="grid gap-8 rounded-[20px] bg-[#00105B] p-8 text-[#FCF9EC] sm:p-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs text-[#C9B5E0]">READY FOR YOUR OPERATIONS TEAM</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Start with your own stock list
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#FCF9EC]/78">
              Choose your business type, then add your first product or review an Excel or CSV file before importing it.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              {isLoggedIn ? (
                <>
                  <Link href="/app">
                    <PhysicsButton variant="ivory" magnetic className="h-11 px-6 font-semibold">
                      <LayoutDashboard className="h-4 w-4" strokeWidth={1.5} /> Dashboard
                    </PhysicsButton>
                  </Link>
                  <PhysicsButton
                    variant="ghost"
                    onClick={handleLogout}
                    className="h-11 border-[#FCF9EC]/25 px-5 text-[#FCF9EC] hover:bg-[#FCF9EC]/10"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.5} /> Logout
                  </PhysicsButton>
                </>
              ) : (
                <>
                  <Link href="/register">
                    <PhysicsButton variant="ivory" magnetic className="h-11 px-6 font-semibold">
                      Register Company <ArrowRight className="h-4 w-4" />
                    </PhysicsButton>
                  </Link>
                  <Link href="/login">
                    <PhysicsButton variant="ghost" className="h-11 border-[#FCF9EC]/25 px-5 text-[#FCF9EC] hover:bg-[#FCF9EC]/10">
                      Sign in to Workspace
                    </PhysicsButton>
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="rounded-[14px] border border-[#FCF9EC]/15 bg-[#071A6E] p-6 lg:col-span-5">
            <h3 className="text-lg font-semibold">Explore before you sign up</h3>
            <p className="mt-2 text-sm text-indigo-100">Switch between two sample warehouses or review how spreadsheet columns match your inventory fields.</p>
            <div className="mt-5 flex flex-wrap gap-5 text-sm underline">
              <a href="#product">View stock overview</a>
              <a href="#ai-excel">Preview an import</a>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Footer */}
      <footer className="border-t border-[#00105B]/12 bg-[#FCF9EC] py-12">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-8">
          <div>
            <ZuvvoLogo />
            <p className="mt-2 text-xs text-[#00105B]/65">
              AI-Powered Warehouse &amp; Supply Chain Management SaaS
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#00105B]/75">
            <a href="#product" className="hover:text-[#00105B]">Product</a>
            <a href="#features" className="hover:text-[#00105B]">Features</a>
            <a href="#ai-excel" className="hover:text-[#00105B]">Import preview</a>
            <a href="#security" className="hover:text-[#00105B]">Privacy &amp; Security</a>
            <a href="#contact" className="hover:text-[#00105B]">Get started</a>
            {isLoggedIn ? (
              <>
                <Link href="/app" className="text-[#6061B6] hover:underline">Dashboard</Link>
                <button type="button" onClick={handleLogout} className="hover:text-[#00105B] cursor-pointer">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="hover:text-[#00105B]">Login</Link>
                <Link href="/register" className="text-[#6061B6] hover:underline">Register</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
