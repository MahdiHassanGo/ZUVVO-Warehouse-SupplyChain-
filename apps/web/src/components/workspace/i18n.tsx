"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Languages } from "lucide-react";

export type Lang = "en" | "bn";

const STORAGE_KEY = "zuvvo_lang";

const BANGLA_DIGITS: Record<string, string> = {
  "0": "০",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",
  "5": "৫",
  "6": "৬",
  "7": "৭",
  "8": "৮",
  "9": "৯",
};

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => BANGLA_DIGITS[d] || d);
}

export const INDUSTRY_LABELS_BN: Record<string, string> = {
  "Distribution & Fulfillment": "ডিস্ট্রিবিউশন ও ডেলিভারি সেন্টার",
  "RMG & Garments": "আরএমজি ও গার্মেন্টস (পোশাক শিল্প)",
  "Construction Materials (Cement, Rod & Hardware)": "নির্মাণ সামগ্রী (সিমেন্ট, রড ও হার্ডওয়্যার)",
  "Supermarket & Retail Store": "সুপারমার্কেট ও খুচরা দোকান",
  "Retail & E-Commerce": "রিটেইল ও ই-কমার্স",
  "FMCG & Cold Chain": "এফএমসিজি ও কোল্ড স্টোরেজ",
  "Manufacturing & Parts": "ম্যানুফ্যাকচারিং ও যন্ত্রাংশ",
};

export const ROLE_LABELS_BN: Record<string, string> = {
  owner: "কোম্পানির মালিক (মূল অ্যাডমিন)",
  admin: "কোম্পানি অ্যাডমিনিস্ট্রেটর",
  hr: "মানবসম্পদ বিভাগ (এইচআর ম্যানেজার)",
  it: "আইটি ও সিস্টেম অ্যাডমিনিস্ট্রেটর",
  manager: "বিভাগীয় ম্যানেজার",
  senior_employee: "সিনিয়র কর্মী (এডিট অনুমোদনকারী)",
  employee: "সাধারণ কর্মী / এমপ্লয়ি",
  operator: "গুদাম অপারেটর",
  viewer: "শুধু দেখার অনুমতি (ভিউয়ার)",
};

export const STATUS_LABELS_BN: Record<string, string> = {
  ordered: "অর্ডার করা হয়েছে",
  partial: "আংশিক প্রাপ্ত",
  received: "গ্রহণ সম্পন্ন",
  dispatched: "পাঠানো হয়েছে",
  approved: "অনুমোদিত",
  analyzed: "বিশ্লেষিত (অনুমোদনের অপেক্ষায়)",
  pending: "অপেক্ষমাণ",
  pending_edit: "এডিট অনুমোদনের অপেক্ষায়",
  rejected: "বাতিল",
  completed: "সম্পন্ন",
  critical: "জরুরি",
  watch: "নজরদারি",
  healthy: "স্বাভাবিক",
};

export const EN_TO_BN: Record<string, string> = {
  // Navigation & shell
  "Dashboard Overview": "ড্যাশবোর্ড একনজরে",
  "Products & Catalog": "পণ্য ও ক্যাটালগ",
  "Warehouses & Storage": "গুদাম ও স্টোরেজ",
  "Suppliers & Vendors": "সাপ্লায়ার ও ভেন্ডর",
  "Customers & Approvals": "ক্রেতা ও অনুমোদন",
  "Purchase Orders": "ক্রয় আদেশ (অর্ডার)",
  "Purchase Orders & Receiving": "ক্রয় আদেশ ও মালামাল গ্রহণ",
  "Inventory & Transfers": "স্টক ও স্থানান্তর",
  "Inventory & Stock Transfers": "স্টক ব্যালেন্স ও স্থানান্তর",
  "Dispatch Memos & Reports": "ডেলিভারি মেমো ও রিপোর্ট",
  "Excel & CSV Upload": "এক্সেল ও সিএসভি আপলোড",
  "AI Assistant & Insights": "এআই সহকারী ও বিশ্লেষণ",
  "Settings, Team & Security": "সেটিংস, টিম ও নিরাপত্তা",
  "Corporate Governance": "কর্পোরেট গভর্ন্যান্স চালু",
  "Standard Workspace": "সাধারণ ওয়ার্কস্পেস",
  "Sign out": "লগআউট",
  "AI Assistant": "এআই সহকারী",
  "Loading tenant workspace...": "কোম্পানির ওয়ার্কস্পেস লোড হচ্ছে...",
  "Low Stock Notifications": "কম স্টক সতর্কবার্তা",
  "No reorder alerts right now.": "এই মুহূর্তে কোনো কম-স্টক সতর্কবার্তা নেই।",
  "ZUVVO SUPER ADMIN ASKING FOR ACCESS FOR 30 MINS": "ZUVVO সুপার অ্যাডমিন ৩০ মিনিটের জন্য সাপোর্ট অ্যাক্সেস চাইছেন",
  "Allow 30 Mins": "৩০ মিনিট অনুমতি দিন",
  "Deny": "বাতিল করুন",

  // Guide bar
  "How to use this": "ব্যবহারবিধি",
  "How to use this page": "এই পাতা ব্যবহারের নিয়ম",
  "Hide Guide": "নির্দেশনা লুকান",
  "Show Step-by-Step Guide": "ধাপে ধাপে নির্দেশনা দেখুন",
  "Settings": "সেটিংস",

  // Dashboard
  "AI Tailor Layout": "এআই সাজানো লেআউট",
  "Analyzing...": "বিশ্লেষণ হচ্ছে...",
  "Customize Cards": "কার্ড পছন্দমতো সাজান",
  "Done": "সম্পন্ন",
  "Toggle visible dashboard widgets": "কোন কার্ডগুলো দেখা যাবে নির্বাচন করুন",
  "Total Available Stock Units": "মোট মজুদ পণ্যের সংখ্যা",
  "Low Stock Warnings": "কম স্টক সতর্কতা",
  "Items at or below safety level": "ন্যূনতম স্টক সীমার নিচে বা সমান পণ্য",
  "Live Company & Data Intelligence Summary": "লাইভ কোম্পানি ও ডাটা বিশ্লেষণ সারাংশ",
  "Active Sector Mode:": "সক্রিয় ব্যবসার ধরন:",
  "Ask AI About Our Data": "ডাটা সম্পর্কে এআই-কে জিজ্ঞাসা করুন",
  "Next Setup Actions:": "পরবর্তী প্রয়োজনীয় ধাপ:",
  "Recent Stock Movements": "সাম্প্রতিক স্টক আনা-নেওয়া",
  "View full report & memos": "সম্পূর্ণ রিপোর্ট ও মেমো দেখুন",
  "No stock movements yet. Receive a purchase order or approve an Excel import to populate the ledger.":
    "এখনো কোনো স্টক লেনদেন হয়নি। মালামাল গ্রহণ করুন অথবা এক্সেল শিট অনুমোদন করুন।",
  "Items Needing Reorder": "পুনরায় অর্ডার প্রয়োজন এমন পণ্য",
  "Create Purchase Order": "নতুন ক্রয় আদেশ (PO) তৈরি করুন",
  "All active SKUs are above reorder thresholds.": "সব পণ্যের স্টক ন্যূনতম সীমার উপরে আছে।",

  // Procurement & Receiving
  "Finish One Quick Step Before Creating Orders": "অর্ডার দেওয়ার আগে নিচের একটি তথ্য যোগ করুন",
  "Save Missing Setup": "তথ্য সংরক্ষণ করুন",
  "Upload Excel / CSV": "এক্সেল / সিএসভি আপলোড",
  "Order Quantity": "অর্ডারের পরিমাণ",
  "Cost Per Unit": "প্রতি ইউনিট কেনা দাম",
  "Print Memo": "মেমো প্রিন্ট",
  "Edit": "এডিট",
  "Locked": "লক করা",
  "Read-only": "শুধু দেখার অনুমতি",
  "Receive Goods": "মালামাল বুঝে নিন",
  "Submit Edit for Approval": "এডিট অনুমোদনের জন্য পাঠান",
  "Save PO Edit": "অর্ডার পরিবর্তন সেভ করুন",
  "Cancel": "বাতিল",
  "Close": "বন্ধ করুন",
  "Assigned By:": "দায়িত্বপ্রাপ্ত:",

  // Inventory & Transfers
  "Stock Count Adjustment (+ Add / - Deduct)": "স্টক হিসাব সংশোধন (+ যোগ / - বিয়োগ)",
  "Quantity Change": "পরিমাণ পরিবর্তন",
  "Apply Adjustment": "সংশোধন সেভ করুন",
  "From Store": "কোন গুদাম থেকে",
  "To Store": "কোন গুদামে যাবে",
  "Quantity": "পরিমাণ",
  "Transfer Stock": "স্টক স্থানান্তর করুন",
  "Rack / Bin": "র‍্যাক / বিন",
  "Available Quantity": "বর্তমান মজুদ",
  "Recent Transfers": "সাম্প্রতিক স্থানান্তর",
  "No stock balances yet. Upload a spreadsheet with quantities, apply a positive stock adjustment above, or receive a purchase order.":
    "এখনো কোনো স্টক ব্যালেন্স নেই। পরিমাণসহ এক্সেল আপলোড করুন, উপরে স্টক যোগ করুন অথবা মালামাল গ্রহণ করুন।",

  // Dispatch & Reports
  "Export CSV Spreadsheet": "সিএসভি (CSV) ডাউনলোড",
  "Export Excel File": "এক্সেল (.xlsx) ডাউনলোড",
  "Enter New Manually": "নতুন ক্রেতার নাম লিখুন",
  "Delivery Destination": "ডেলিভারির ঠিকানা / গন্তব্য",
  "Dispatch": "ডিসপ্যাচ / ডেলিভারি দিন",
  "Order Number": "অর্ডার নম্বর",
  "Warehouse": "গুদাম / স্টোর",
  "Customer & Delivery Address": "ক্রেতা ও ডেলিভারির ঠিকানা",
  "Items": "মালামাল",
  "Assigned By (Contact)": "ইস্যুকারী (যোগাযোগ নম্বর)",
  "Status": "অবস্থা",
  "Actions & Print": "অ্যাকশন ও প্রিন্ট মেমো",
  "Submit for Senior Approval": "সিনিয়র অনুমোদনের জন্য পাঠান",
  "Save Order Edit": "পরিবর্তন সেভ করুন",

  // Catalog (Products, Warehouses, Suppliers)
  "Category": "ক্যাটাগরি / ধরন",
  "Unit": "একক",
  "Minimum Alert": "সর্বনিম্ন স্টক সীমা",
  "Cost Price": "ক্রয়মূল্য",
  "Add Item": "পণ্য যোগ করুন",
  "Available Stock": "মজুদ স্টক",
  "Minimum Level": "সর্বনিম্ন সীমা",
  "Unit Cost": "প্রতি ইউনিট দাম",
  "Sector & Sheet Details": "ব্যবসা ও শিটের অতিরিক্ত তথ্য",
  "Remove": "মুছে ফেলুন",
  "No items found. Add an item above or upload an Excel/CSV spreadsheet.":
    "কোনো পণ্য পাওয়া যায়নি। উপরে নতুন পণ্য যোগ করুন বা এক্সেল/সিএসভি আপলোড করুন।",
  "Short Code": "সংক্ষিপ্ত কোড",
  "Site Name": "গুদাম বা স্টোরের নাম",
  "City / Area": "শহর / এলাকা",
  "Add Rack / Shelf / Bay Location": "র‍্যাক / তাক / বিন ঠিকানা যোগ করুন",
  "Rack Code": "র‍্যাক কোড",
  "Zone": "জোন",
  "Aisle-Bin": "আইল-বিন",
  "Add Rack Location": "র‍্যাক লোকেশন যোগ করুন",
  "No rack bins configured yet.": "এখনো কোনো র‍্যাক বা বিন সেট করা হয়নি।",
  "No storage sites created yet. Add one above or approve an Excel/CSV upload that includes a Warehouse column.":
    "এখনো কোনো গুদাম তৈরি হয়নি। উপরে যোগ করুন বা গুদাম কলামসহ এক্সেল আপলোড করুন।",
  "Vendor Code": "সাপ্লায়ার কোড",
  "Phone": "ফোন নম্বর",
  "Email": "ইমেইল",
  "Lead Time (Days)": "ডেলিভারি সময় (দিন)",
  "Lead Time": "ডেলিভারি সময়",
  "Reliability": "বিশ্বাসযোগ্যতা",

  // Customers & Approvals
  "Code (Optional)": "কোড (ঐচ্ছিক)",
  "Delivery Address": "ডেলিভারির ঠিকানা",
  "No customers added yet.": "এখনো কোনো ক্রেতা যোগ করা হয়নি।",
  "Pending Approvals": "অনুমোদনের অপেক্ষায় থাকা পরিবর্তন",
  "Approve": "অনুমোদন দিন",
  "Reject": "বাতিল করুন",
  "Save Changes": "পরিবর্তন সংরক্ষণ করুন",

  // Excel Upload & Reset
  "Clear Current Data & Re-Upload": "বর্তমান ডাটা মুছে নতুন ফাইল দিন",
  "Sample Bangla/English Excel": "নমুনা বাংলা/ইংরেজি এক্সেল",
  "Remove all current uploaded Excel/CSV files & imported data?":
    "আপলোড করা সব এক্সেল/সিএসভি ফাইল ও ডাটা মুছে ফেলতে চান?",
  "This deletes your uploaded spreadsheet files and clears unlinked catalog items, opening stock balances, auto-created warehouses, suppliers, and buyers so you can upload a fresh corrected spreadsheet. Items linked to existing Purchase Orders or Dispatches stay untouched.":
    "এটি আপনার আপলোড করা সব ফাইল এবং আনলিঙ্কড পণ্য, স্টক, গুদাম, সাপ্লায়ার ও ক্রেতার তথ্য মুছে দেবে যাতে আপনি ঠিক করা নতুন ফাইল আপলোড করতে পারেন। তবে চালু থাকা অর্ডার বা ডিসপ্যাচের পণ্য সুরক্ষিত থাকবে।",
  "Yes, Clear Data & Start Fresh": "হ্যাঁ, ডাটা মুছে নতুন করে শুরু করুন",
  "Drop .xlsx or .csv file here, or click to select":
    "আপনার .xlsx বা .csv ফাইল এখানে ছেড়ে দিন অথবা ক্লিক করে বাছাই করুন",
  "Encrypting & analyzing spreadsheet...": "ফাইল এনক্রিপ্ট ও এআই বিশ্লেষণ হচ্ছে...",
  "Supports Bengali headers (এসকেইউ, পণ্যের নাম, পরিমাণ), Bengali numerals (১৫০), and custom columns":
    "বাংলা হেডার (এসকেইউ, পণ্যের নাম, পরিমাণ), বাংলা সংখ্যা (১৫০) এবং যেকোনো কাস্টম কলাম কাজ করে",
  "Approve & Commit to Database": "অনুমোদন করে ডাটাবেসে সেভ করুন",
  "Remove File & Undo Data": "ফাইল সরান ও ডাটা ফিরিয়ে নিন",
  "Discard": "বাতিল করুন",
  "Confirm Remove": "মুছে ফেলা নিশ্চিত করুন",
  "Uploaded Spreadsheet History": "আপলোড করা ফাইলের তালিকা",
  "Data quality notes": "ডাটা যাচাই সংক্রান্ত তথ্য",
  "Source": "শিটের কলাম",

  // AI Insights & Assistant
  "Sync Vector Search Index": "ভেক্টর সার্চ আপডেট করুন",
  "Refresh": "রিফ্রেশ",
  "How AI Understands Your Company & Uploaded Data": "আপনার কোম্পানি ও আপলোড করা ডাটা সম্পর্কে এআই-এর বিশ্লেষণ",
  "Company Knowledge Base (SOPs, Policies & Manuals)": "কোম্পানির নিয়মাবলি ও নির্দেশিকা (এসওপি ও ম্যানুয়াল)",
  "Index Document": "ডকুমেন্ট সেভ করুন",
  "Tenant AI Onboarding Budget": "এআই ব্যবহারের বাজেট সীমা",
  "Reorder Status": "রিঅর্ডার অবস্থা",
  "Current": "বর্তমান স্টক",
  "Reorder Pt": "সর্বনিম্ন সীমা",
  "Suggested Order": "প্রস্তাবিত অর্ডার",
  "Urgency": "জরুরিতা",
  "ZUVVO Operations Assistant": "ZUVVO অপারেশন এআই সহকারী",
  "Ask ZUVVO": "জিজ্ঞাসা করুন",
  "Sending...": "পাঠানো হচ্ছে...",
  "Ask about live stock, top customers, POs, or SOPs":
    "লাইভ স্টক, ক্রেতা, পারচেজ অর্ডার বা গুদামের নিয়ম সম্পর্কে প্রশ্ন করুন",
  "All warehouses": "সব গুদাম / স্টোর",
  "Copy": "কপি",
  "Copied": "কপি হয়েছে",
  "View verified sources": "যাচাইকৃত সূত্র দেখুন",
  "Hide verified sources": "সূত্র লুকান",

  // Print Memo Modal
  "Print Official Warehouse Memo": "অফিসিয়াল গুদাম মেমো প্রিন্ট করুন",
  "Includes company logistics header and verified staff issuer contact details":
    "কোম্পানির নাম ও মেমো প্রস্তুতকারী কর্মীর যাচাইকৃত ফোন নম্বরসহ প্রিন্ট হবে",
  "DELIVERY & DISPATCH MEMO": "ডেলিভারি ও ডিসপ্যাচ চালান মেমো",
  "PURCHASE ORDER MEMO": "ক্রয় আদেশ (পারচেজ) মেমো",
  "Business Type": "ব্যবসার ধরন",
  "Issued Date": "ইস্যুর তারিখ",
  "Assigned & Issued By": "প্রস্তুতকারী ও দায়িত্বপ্রাপ্ত কর্মী",
  "Contact Number": "যোগাযোগের নম্বর",
  "Item Code (SKU)": "পণ্য কোড",
  "Product Name": "পণ্যের নাম",
  "Memo Notes": "মেমোর নোট",
  "Issued By (Account Verified)": "ইস্যুকারী (অ্যাকাউন্ট ভেরিফায়েড)",
  "Warehouse Dispatcher": "গুদাম ডিসপ্যাচার",
  "Checked & Verified": "যাচাইকৃত",
  "Receiver Signature": "গ্রহীতার স্বাক্ষর",

  // Settings
  "Company Settings, Team Access & Security": "কোম্পানি সেটিংস, টিম অ্যাক্সেস ও নিরাপত্তা",
  "My Contact Profile (Printed Memo Stamp)": "আমার যোগাযোগের তথ্য (প্রিন্ট মেমোতে থাকবে)",
  "Your Full Name": "আপনার পূর্ণ নাম",
  "Your Phone Number": "আপনার মোবাইল নম্বর",
  "Save My Contact Details": "আমার তথ্য সেভ করুন",
  "Company Name & Business Type": "কোম্পানির নাম ও ব্যবসার ধরন",
  "Company / Logistics Name": "কোম্পানি / লজিস্টিকসের নাম",
  "Warehouse / Industry Type": "গুদাম / শিল্পের ধরন",
  "Save Company Profile": "কোম্পানির তথ্য সেভ করুন",
  "Corporate Governance Mode": "কর্পোরেট গভর্ন্যান্স মোড",
  "Enable Corporate Mode": "কর্পোরেট মোড চালু করুন",
  "Team Hierarchy & Per-User Access Control": "কর্মীদের পদবি ও কাজের অনুমতি নিয়ন্ত্রণ",
  "Add Team Member": "নতুন কর্মী যোগ করুন",
  "Save Permissions": "অনুমতি সেভ করুন",
  "Edit Access": "অনুমতি পরিবর্তন",
  "Company Module Selection": "কোম্পানির প্রয়োজনীয় মডিউল নির্বাচন",
  "Save Modules": "মডিউল সেভ করুন",
  "Two-Factor Authentication (TOTP)": "দুই-স্তরের নিরাপত্তা (২এফএ / টিওটিপি)",
  "Set Up MFA": "নিরাপত্তা কোড সেট করুন",
  "Immutable Audit Trail": "অপরিবর্তনীয় অডিট লগ ইতিহাস",
};

type LangContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  tx: (enText: string, bnOverride?: string) => string;
  tr: (enText: string, bnText: string) => string;
  num: (val: number | string) => string;
  industryLabel: (industry: string) => string;
  roleLabel: (role: string) => string;
  hierarchyLabel: (rank?: number) => string;
  statusLabel: (status: string) => string;
};

const LangContext = createContext<LangContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "bn" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage access restriction
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "bn" : "en");
  }, [lang, setLang]);

  const tx = useCallback(
    (enText: string, bnOverride?: string) => {
      if (lang === "en") return enText;
      if (bnOverride) return bnOverride;
      return EN_TO_BN[enText] || EN_TO_BN[enText.trim()] || enText;
    },
    [lang]
  );

  const tr = useCallback(
    (enText: string, bnText: string) => (lang === "bn" ? bnText : enText),
    [lang]
  );

  const num = useCallback(
    (val: number | string) => (lang === "bn" ? toBanglaDigits(val) : String(val)),
    [lang]
  );

  const industryLabel = useCallback(
    (industry: string) => (lang === "bn" ? INDUSTRY_LABELS_BN[industry] || industry : industry),
    [lang]
  );

  const roleLabel = useCallback(
    (role: string) => {
      if (lang === "bn") return ROLE_LABELS_BN[role] || role;
      const enRoles: Record<string, string> = {
        owner: "Company Owner (Main Admin)",
        admin: "Company Administrator",
        hr: "Human Resources (HR Manager)",
        it: "IT & System Administrator",
        manager: "Department Manager",
        senior_employee: "Senior Employee (Can Approve Edits)",
        employee: "Staff Member / Employee",
        operator: "Warehouse Operator",
        viewer: "Read-Only Viewer",
      };
      return enRoles[role] || role;
    },
    [lang]
  );

  const hierarchyLabel = useCallback(
    (rank = 20) => {
      if (lang === "bn") {
        if (rank >= 100) return "মূল অ্যাকাউন্ট মালিক";
        if (rank >= 80) return "কোম্পানি অ্যাডমিনিস্ট্রেটর";
        if (rank >= 60) return "বিভাগীয় ম্যানেজার";
        if (rank >= 40) return "সিনিয়র অনুমোদনকারী";
        if (rank >= 20) return "সাধারণ কর্মী";
        return "শুধু দেখার অনুমতি";
      }
      if (rank >= 100) return "Main Account Owner";
      if (rank >= 80) return "Company Administrator";
      if (rank >= 60) return "Department Manager / Lead";
      if (rank >= 40) return "Senior Reviewer";
      if (rank >= 20) return "Standard Staff";
      return "Read-Only";
    },
    [lang]
  );

  const statusLabel = useCallback(
    (status: string) => {
      if (lang === "en") return status;
      return STATUS_LABELS_BN[status.toLowerCase()] || status;
    },
    [lang]
  );

  return (
    <LangContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        tx,
        tr,
        num,
        industryLabel,
        roleLabel,
        hierarchyLabel,
        statusLabel,
      }}
    >
      {children}
    </LangContext.Provider>
  );
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => undefined,
      toggleLang: () => undefined,
      tx: (enText) => enText,
      tr: (enText) => enText,
      num: (val) => String(val),
      industryLabel: (i) => i,
      roleLabel: (r) => r,
      hierarchyLabel: () => "Standard Staff",
      statusLabel: (s) => s,
    };
  }
  return ctx;
}

export function LanguageToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language switcher (English / Bangla)"
      className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs"
    >
      <Languages className="mx-1.5 h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
          lang === "en" ? "bg-[#00105B] text-[#FCF9EC]" : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("bn")}
        className={`rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
          lang === "bn" ? "bg-[#00105B] text-[#FCF9EC]" : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
        }`}
      >
        বাংলা
      </button>
    </div>
  );
}
