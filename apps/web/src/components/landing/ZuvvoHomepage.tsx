"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  Database,
  FileSpreadsheet,
  GitCompareArrows,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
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
  WarehouseParticleVortex,
} from "@/components/motion/effects";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CONNECTED_FLOW = [
  { key: "inventory", label: "Inventory", icon: Boxes, note: "Real-time on-hand & reserved stock per bin" },
  { key: "warehouses", label: "Warehouses", icon: Warehouse, note: "Multi-site zones, aisles & rack coordinates" },
  { key: "suppliers", label: "Suppliers", icon: Users, note: "Lead-time tracking & reliability scoring" },
  { key: "procurement", label: "Procurement", icon: FileSpreadsheet, note: "Draft, ordered & partial purchase orders" },
  { key: "receiving", label: "Receiving", icon: PackageCheck, note: "Atomic inbound verification against PO lines" },
  { key: "transfers", label: "Transfers", icon: GitCompareArrows, note: "Balanced inter-warehouse debit & credit" },
  { key: "dispatch", label: "Dispatch", icon: Truck, note: "Outbound stock validation before shipment" },
  { key: "ai", label: "AI Intelligence", icon: Layers, note: "Bangla/English mapping & reorder alerts" },
];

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
    openPOs: "7",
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
    openPOs: "3",
    bars: [44, 52, 69, 64, 71, 82, 55],
    rows: [
      { sku: "CT-410", name: "Corrugated Export Pallet", bin: "P-04-01", qty: "310", status: "Healthy" },
      { sku: "CT-418", name: "Moisture Barrier Liner", bin: "P-01-07", qty: "12", status: "Low Stock" },
      { sku: "DH-109", name: "Handheld RFID Scanner", bin: "S-01-02", qty: "15", status: "Healthy" },
    ],
  },
};

export function ZuvvoHomepage() {
  const reduced = useReducedMotion();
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
  const [activeFlow, setActiveFlow] = useState(0);
  const [excelTab, setExcelTab] = useState<keyof typeof EXCEL_DEMOS>("mixed");
  const [excelView, setExcelView] = useState<"before" | "after">("after");
  const [previewHub, setPreviewHub] = useState<"dhaka" | "ctg">("dhaka");
  const [contactSent, setContactSent] = useState(false);

  // Smooth scrolling via Lenis + GSAP ScrollTrigger staggered cards
  useEffect(() => {
    if (reduced) return;
    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const ctx = gsap.context(() => {
      gsap.from(".gsap-step-card", {
        scrollTrigger: { trigger: "#how-it-works", start: "top 80%", once: true },
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power2.out",
      });
    });

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      ctx.revert();
    };
  }, [reduced]);

  const demo = EXCEL_DEMOS[excelTab];
  const hub = DASHBOARD_SAMPLE[previewHub];

  return (
    <div className="min-h-screen bg-[#FCF9EC] text-[#00105B]">
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#00105B]/10 bg-[#FCF9EC]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link href="/" className="focus-visible:rounded-md">
            <ZuvvoLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#00105B]/80 lg:flex" aria-label="Primary">
            <a href="#product" className="hover:text-[#00105B] transition-colors">Product</a>
            <a href="#features" className="hover:text-[#00105B] transition-colors">Features</a>
            <a href="#ai-excel" className="hover:text-[#00105B] transition-colors">AI Capabilities</a>
            <a href="#how-it-works" className="hover:text-[#00105B] transition-colors">How It Works</a>
            <a href="#security" className="hover:text-[#00105B] transition-colors">Security</a>
            <a href="#contact" className="hover:text-[#00105B] transition-colors">Contact</a>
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
              <a href="#ai-excel" onClick={() => setMobileOpen(false)} className="py-1.5">AI Capabilities</a>
              <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="py-1.5">How It Works</a>
              <a href="#security" onClick={() => setMobileOpen(false)} className="py-1.5">Security</a>
              <a href="#contact" onClick={() => setMobileOpen(false)} className="py-1.5">Contact</a>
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

      {/* 2. Hero Section */}
      <section className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-[#00105B] text-[#FCF9EC]">
        <div className="zuvvo-bay-grid absolute inset-0 opacity-65" aria-hidden="true" />

        {/* Full-hero Three.js Particle Vortex + Cursor Repel */}
        <div className="absolute inset-0 opacity-95">
          <WarehouseParticleVortex />
        </div>

        {/* Calm navy legibility veil behind typography while keeping right/backdrop open for 3D motion */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_24%_50%,rgba(0,16,91,0.82)_0%,rgba(0,16,91,0.42)_48%,transparent_82%)]"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
          <div className="max-w-4xl">
            <motion.p
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="font-mono text-xs tracking-wider text-[#C9B5E0]"
            >
              ZUVVO · ENTERPRISE WAREHOUSE &amp; SUPPLY CHAIN PLATFORM
            </motion.p>

            <motion.h1
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
              className="mt-4 text-4xl font-semibold tracking-[-0.03em] leading-[1.05] text-[#FCF9EC] sm:text-5xl lg:text-[64px]"
            >
              Your Entire Warehouse. Connected. Intelligent. Under Control.
            </motion.h1>

            <motion.p
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: EASE }}
              className="mt-6 max-w-2xl text-base leading-7 text-[#FCF9EC]/85 sm:text-lg"
            >
              Transform your inventory and supply chain operations with an AI-powered platform that understands your business, organizes your data and helps you make smarter operational decisions.
            </motion.p>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: EASE }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <Link href={isLoggedIn ? "/app" : "/register"}>
                <PhysicsButton variant="ivory" magnetic className="h-12 px-6 text-sm font-semibold">
                  {isLoggedIn ? "Dashboard" : "Get Started"} <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </PhysicsButton>
              </Link>
              <a href="#dashboard-showcase">
                <PhysicsButton variant="ghost" className="h-12 border-[#FCF9EC]/25 px-6 text-sm text-[#FCF9EC] hover:bg-[#FCF9EC]/10">
                  Explore Platform
                </PhysicsButton>
              </a>
            </motion.div>

            <div className="mt-12 grid max-w-2xl grid-cols-1 gap-6 border-t border-[#FCF9EC]/15 pt-6 text-xs text-[#C9B5E0] sm:grid-cols-3">
              <div>
                <div className="text-base font-medium text-[#FCF9EC]">Bangla &amp; English</div>
                <div className="mt-1 text-[#FCF9EC]/65">Bilingual spreadsheets &amp; memos</div>
              </div>
              <div>
                <div className="text-base font-medium text-[#FCF9EC]">Private Workspaces</div>
                <div className="mt-1 text-[#FCF9EC]/65">Dedicated company data isolation</div>
              </div>
              <div>
                <div className="text-base font-medium text-[#FCF9EC]">Audit-Ready Ledger</div>
                <div className="mt-1 text-[#FCF9EC]/65">Stock, procurement &amp; dispatch control</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Product Overview */}
      <section id="product" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <ClipReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#6061B6]">Connected operations architecture</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Every warehouse step linked to one auditable ledger
            </h2>
            <p className="mt-3 text-base text-[#00105B]/75">
              Select a link in the supply chain to inspect how ZUVVO keeps stock balances synchronized from supplier purchase order to outbound dispatch.
            </p>
          </div>
        </ClipReveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONNECTED_FLOW.map((node, index) => {
            const Icon = node.icon;
            const active = activeFlow === index;
            return (
              <button
                key={node.key}
                type="button"
                onClick={() => setActiveFlow(index)}
                className={`text-left rounded-[14px] border p-5 transition-colors cursor-pointer ${
                  active
                    ? "border-[#00105B] bg-[#00105B] text-[#FCF9EC]"
                    : "border-[#00105B]/12 bg-white text-[#00105B] hover:border-[#6061B6]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`h-5 w-5 ${active ? "text-[#C9B5E0]" : "text-[#6061B6]"}`} strokeWidth={1.5} />
                  <span className={`font-mono text-xs tabular-nums ${active ? "text-[#C9B5E0]" : "text-[#00105B]/45"}`}>
                    0{index + 1}
                  </span>
                </div>
                <div className="mt-4 text-base font-medium">{node.label}</div>
                <p className={`mt-1.5 text-sm leading-5 ${active ? "text-[#FCF9EC]/80" : "text-[#00105B]/70"}`}>
                  {node.note}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. AI-Powered Data Understanding */}
      <section id="ai-excel" className="border-y border-[#00105B]/10 bg-[#F4EFE0]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#6061B6]">AI-powered Excel &amp; CSV understanding</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Upload Bangla, English, or mixed sheets. Approve before write.
              </h2>
              <p className="mt-3 text-base text-[#00105B]/75">
                Excel Upload → AI Understanding → Data Mapping → Validation → Organized Database. AI never writes directly to production tables without human sign-off.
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

      {/* 7. Dashboard Showcase */}
      <section id="dashboard-showcase" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs text-[#6061B6]">Workspace preview</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              High-clarity dashboard built for daily operations
            </h2>
          </div>
          <div className="inline-flex rounded-lg border border-[#00105B]/15 bg-white p-1">
            <button
              type="button"
              onClick={() => setPreviewHub("dhaka")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                previewHub === "dhaka" ? "bg-[#00105B] text-[#FCF9EC]" : "text-[#00105B]/70"
              }`}
            >
              Dhaka Central
            </button>
            <button
              type="button"
              onClick={() => setPreviewHub("ctg")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                previewHub === "ctg" ? "bg-[#00105B] text-[#FCF9EC]" : "text-[#00105B]/70"
              }`}
            >
              Chattogram Port
            </button>
          </div>
        </div>

        <div className="mt-8 rounded-[18px] border border-[#00105B]/15 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#00105B]/10 pb-4">
            <div className="font-medium">{hub.name}</div>
            <Link
              href={isLoggedIn ? "/app" : "/register"}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6061B6] hover:underline"
            >
              {isLoggedIn ? "Open live workspace" : "Launch live workspace"} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Active SKUs", value: hub.skus },
              { label: "Units on Hand", value: hub.units },
              { label: "Low Stock Alerts", value: hub.lowStock },
              { label: "Open Purchase Orders", value: hub.openPOs },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-[#00105B]/10 bg-[#FCF9EC] p-4">
                <div className="text-xs text-[#00105B]/65">{kpi.label}</div>
                <div className="mt-2 font-mono text-2xl font-medium tabular-nums">{kpi.value}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#00105B]/10 bg-[#FCF9EC]/60 p-4 lg:col-span-5">
              <div className="text-xs font-medium text-[#00105B]/75">7-Day Ledger Throughput</div>
              <div className="mt-4 flex h-36 items-end gap-3">
                {hub.bars.map((val, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                    <div
                      className="w-full rounded-t-md transition-all duration-300"
                      style={{
                        height: `${val}%`,
                        backgroundColor: i === 4 ? "#6061B6" : "rgba(0, 16, 91, 0.22)",
                      }}
                    />
                    <span className="font-mono text-[10px] text-[#00105B]/60">D{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#00105B]/10 lg:col-span-7">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#00105B]/10 bg-[#FCF9EC] text-xs text-[#00105B]/70">
                    <th className="px-4 py-2.5 font-medium">SKU</th>
                    <th className="px-4 py-2.5 font-medium">Product</th>
                    <th className="px-4 py-2.5 font-medium">Bin</th>
                    <th className="px-4 py-2.5 text-right font-medium">On Hand</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {hub.rows.map((r) => (
                    <tr key={r.sku} className="border-b border-[#00105B]/8 last:border-0">
                      <td className="px-4 py-2.5 font-mono text-xs">{r.sku}</td>
                      <td className="px-4 py-2.5 text-xs sm:text-sm">{r.name}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#00105B]/65">{r.bin}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{r.qty}</td>
                      <td className="px-4 py-2.5 text-xs">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 font-medium ${
                            r.status === "Low Stock"
                              ? "bg-[#C9B5E0]/50 text-[#00105B]"
                              : "bg-[#00105B]/8 text-[#00105B]"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            From raw spreadsheet to live warehouse operations in six steps
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Register your company workspace and owner account",
            "Select only the warehouse and supply chain modules you need",
            "Upload your existing Bangla, English, or mixed Excel files",
            "Let AI understand columns, units, and data quality gaps",
            "Review and approve the mapped schema before database write",
            "Manage receiving, transfers, dispatches, and AI reorder alerts",
          ].map((step, i) => (
            <div
              key={step}
              className="gsap-step-card rounded-[14px] border border-[#00105B]/12 bg-white p-5"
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
              Launch your company&apos;s warehouse workspace today
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#FCF9EC]/78">
              Create your ZUVVO company workspace in under a minute, upload a Bangla or English spreadsheet, and verify real-time stock control.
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
            <h3 className="text-base font-medium">Request guided walkthrough</h3>
            {contactSent ? (
              <div className="mt-4 rounded-lg border border-[#C9B5E0]/35 bg-[#00105B]/60 p-4 text-sm text-[#FCF9EC]">
                Request noted. Proceed directly to <Link href="/register" className="underline text-[#C9B5E0]">company registration</Link> to test ZUVVO immediately.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="mt-4 space-y-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Company name"
                  className="w-full rounded-lg border border-[#FCF9EC]/20 bg-[#00105B]/70 px-3.5 py-2.5 text-sm text-[#FCF9EC] placeholder:text-[#FCF9EC]/45"
                />
                <input
                  type="email"
                  required
                  placeholder="Work email"
                  className="w-full rounded-lg border border-[#FCF9EC]/20 bg-[#00105B]/70 px-3.5 py-2.5 text-sm text-[#FCF9EC] placeholder:text-[#FCF9EC]/45"
                />
                <PhysicsButton type="submit" variant="secondary" className="w-full">
                  Request Demo
                </PhysicsButton>
              </form>
            )}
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
            <a href="#ai-excel" className="hover:text-[#00105B]">Documentation</a>
            <a href="#security" className="hover:text-[#00105B]">Privacy &amp; Security</a>
            <a href="#contact" className="hover:text-[#00105B]">Terms &amp; Contact</a>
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
