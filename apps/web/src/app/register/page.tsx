"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Check } from "lucide-react";
import { apiFetch, ApiError, setStoredTokens } from "@/lib/api";
import { ZuvvoLogo } from "@/components/ui/ZuvvoLogo";
import { INDUSTRY_OPTIONS } from "@/components/workspace/labels";
import { LanguageProvider, LanguageToggle, useLang } from "@/components/workspace/i18n";
import { getIndustryProfile } from "@/components/workspace/industryProfiles";

const modules = [
  ["warehouses", "Storage sites", "গুদাম"],
  ["inventory", "Inventory", "মজুদ"],
  ["dispatch", "Dispatch", "ডেলিভারি"],
  ["reporting", "Reports", "রিপোর্ট"],
  ["ai_import", "Excel & CSV", "এক্সেল ও CSV"],
  ["suppliers", "Suppliers", "সরবরাহকারী"],
  ["procurement", "Purchase orders", "ক্রয় আদেশ"],
  ["receiving", "Receiving", "পণ্য গ্রহণ"],
  ["transfers", "Transfers", "স্থানান্তর"],
  ["ai_insights", "AI assistant", "এআই সহকারী"],
];
const all = modules.map(([id]) => id);
const basic = all.slice(0, 5);

export default function RegisterPage() {
  return (
    <LanguageProvider>
      <Registration />
    </LanguageProvider>
  );
}

function Registration() {
  const { lang, tr, industryLabel } = useLang();
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [industry, setIndustry] = useState(INDUSTRY_OPTIONS[0]);
  const [selected, setSelected] = useState(all);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { examples, terms } = getIndustryProfile(industry, [], lang);

  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const fields = new FormData(event.currentTarget);
    const owner = String(fields.get("owner")).trim();
    if (company.trim().length < 2 || owner.length < 2 || !selected.length) {
      setError(
        tr(
          "Use at least two characters for both names and choose at least one tool.",
          "দুটি নামেই অন্তত দুই অক্ষর লিখুন এবং অন্তত একটি সেবা বেছে নিন।",
        ),
      );
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await apiFetch<{ access_token: string; refresh_token: string }>(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            company_name: company.trim(),
            industry,
            full_name: owner,
            phone: String(fields.get("phone")).trim(),
            email: fields.get("email"),
            password: fields.get("password"),
            selected_modules: selected,
          }),
        },
        false,
      );
      setStoredTokens(result.access_token, result.refresh_token);
      router.replace("/app");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? tr(
              "This email already has an account. Sign in or use another email.",
              "এই ইমেইলে অ্যাকাউন্ট আছে। সাইন ইন করুন বা অন্য ইমেইল দিন।",
            )
          : err instanceof ApiError && err.status !== 422
            ? err.message
            : tr(
                "Couldn’t register. Check your details and connection.",
                "নিবন্ধন করা যায়নি। তথ্য ও সংযোগ পরীক্ষা করুন।",
              ),
      );
      setLoading(false);
    }
  }

  return (
    <main className="setup min-h-screen bg-[var(--bg)] px-4 py-6">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/">
            <ZuvvoLogo />
          </Link>
          <div className="flex items-center gap-4">
            <LanguageToggle />
            <Link className="text-sm font-semibold" href="/login">
              {tr("Sign in", "সাইন ইন")}
            </Link>
          </div>
        </header>
        <form
          onSubmit={register}
          className="mt-8 grid overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-sm md:grid-cols-[1.15fr_1fr]"
        >
          <div className="min-w-0 space-y-5 p-6 sm:p-10">
            <h1 className="text-3xl font-semibold tracking-tight">
              {tr("Set up your business", "আপনার ব্যবসা সেট আপ করুন")}
            </h1>
            <label>
              {tr("Business name", "ব্যবসার নাম")}
              <input
                required
                minLength={2}
                maxLength={160}
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={tr("Padma Traders", "পদ্মা ট্রেডার্স")}
              />
            </label>
            <label>
              {tr("Business type", "ব্যবসার ধরন")}
              <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
                {INDUSTRY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {industryLabel(option)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr("Owner’s full name", "মালিকের পুরো নাম")}
              <input name="owner" required autoComplete="name" minLength={2} maxLength={160} />
            </label>
            <label>
              {tr("Phone for printed memos (optional)", "মেমোর জন্য ফোন নম্বর (ঐচ্ছিক)")}
              <input type="tel" name="phone" autoComplete="tel" maxLength={64} />
            </label>
            <label>
              {tr("Email", "ইমেইল")}
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <label>
              {tr("Password (8 or more characters)", "পাসওয়ার্ড (অন্তত ৮ অক্ষর)")}
              <input
                type="password"
                name="password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </label>
          </div>
          <div className="flex min-w-0 flex-col gap-5 bg-[#eef0fc] p-6 sm:p-9">
            <div className="rounded-2xl bg-[#08164f] p-5 text-white">
              <div className="flex items-center gap-2 text-xs text-indigo-200">
                <Building2 size={16} />
                {tr("Workspace preview", "ওয়ার্কস্পেসের নমুনা")}
              </div>
              <h2 className="mt-3 text-xl font-semibold [overflow-wrap:anywhere]">
                {company.trim() || tr("Your business", "আপনার ব্যবসা")}
              </h2>
              <p className="mt-1 text-sm text-indigo-100">{industryLabel(industry)}</p>
              <div className="mt-5 border-t border-white/20 pt-4 text-xs text-indigo-200">
                {tr("Example only", "শুধু উদাহরণ")} · {terms.itemCodeLabel} {examples.sku}
              </div>
              <p className="mt-1 text-sm">
                {examples.productName} · {examples.unit}
              </p>
            </div>
            <div>
              <h2 className="font-semibold">{tr("Choose your tools", "প্রয়োজনীয় সেবা বেছে নিন")}</h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {tr("Change these anytime in Settings.", "সেটিংস থেকে পরে পরিবর্তন করতে পারবেন।")}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[basic, all].map((ids, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={ids.length === selected.length && ids.every((id) => selected.includes(id))}
                    onClick={() => setSelected(ids)}
                    className="rounded-lg border border-indigo-200 bg-white p-3 text-sm font-medium aria-pressed:border-[#00105b] aria-pressed:bg-[#00105b] aria-pressed:text-white"
                  >
                    {i ? tr("Full operations", "সব সেবা") : tr("Small shop", "ছোট দোকান")}
                  </button>
                ))}
              </div>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer py-1">
                  {tr("Customize tools", "সেবা পরিবর্তন করুন")} ({selected.length})
                </summary>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {modules.map(([id, en, bn]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected.includes(id)}
                      onClick={() =>
                        setSelected(
                          selected.includes(id) ? selected.filter((key) => key !== id) : [...selected, id],
                        )
                      }
                      className="flex items-center justify-between rounded-lg bg-white p-2 text-left text-xs aria-pressed:ring-1 aria-pressed:ring-indigo-500"
                    >
                      {tr(en, bn)}
                      {selected.includes(id) && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </details>
            </div>
            <p className="mt-auto text-sm leading-6">
              {tr(
                "Your workspace starts empty. Add your own products after signup.",
                "শুরুতে ওয়ার্কস্পেস খালি থাকবে। নিবন্ধনের পর নিজের পণ্য যোগ করুন।",
              )}
            </p>
            {error && (
              <p role="alert" className="text-sm text-red-800">
                {error}
              </p>
            )}
            <button
              disabled={loading}
              className="flex items-center justify-center gap-3 rounded-xl bg-[#00105b] p-4 font-semibold text-white hover:bg-indigo-900"
            >
              {loading ? tr("Creating…", "তৈরি হচ্ছে…") : tr("Create workspace", "ওয়ার্কস্পেস তৈরি করুন")}
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
