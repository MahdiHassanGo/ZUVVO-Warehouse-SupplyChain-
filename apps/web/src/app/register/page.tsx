"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";

import { apiFetch, ApiError, setStoredTokens } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { ZuvvoLogo } from "@/components/ui/ZuvvoLogo";
import { INDUSTRY_OPTIONS } from "@/components/workspace/labels";

const MODULE_OPTIONS = [
  { id: "warehouses", label: "Warehouses & Storage Bays" },
  { id: "suppliers", label: "Suppliers & Vendors" },
  { id: "procurement", label: "Purchase Orders" },
  { id: "receiving", label: "Goods Receiving" },
  { id: "inventory", label: "Inventory Management" },
  { id: "transfers", label: "Stock Transfers" },
  { id: "dispatch", label: "Dispatch & Delivery Memos" },
  { id: "reporting", label: "Inventory Reports & Exports" },
  { id: "ai_import", label: "AI Excel & CSV Upload (Bangla / English)" },
  { id: "ai_insights", label: "AI Assistant & Insights" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("Distribution & Fulfillment");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedModules, setSelectedModules] = useState<string[]>(MODULE_OPTIONS.map((m) => m.id));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleModule(id: string) {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token: string; refresh_token: string }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          company_name: companyName,
          industry,
          full_name: fullName,
          phone,
          email,
          password,
          selected_modules: selectedModules,
        }),
      });
      setStoredTokens(res.access_token, res.refresh_token);
      router.push("/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="zuvvo-grid-bg min-h-screen bg-[#FCF9EC] px-4 py-10 text-[#00105B]">
      <div className="mx-auto max-w-4xl rounded-[20px] border border-[#00105B]/15 bg-white p-6 shadow-sm sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/">
            <ZuvvoLogo />
          </Link>
          <Link href="/login" className="text-xs font-medium text-[#6061B6] hover:underline">
            Already have a workspace? Sign in
          </Link>
        </div>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">
          Create your company warehouse workspace
        </h1>
        <p className="mt-1.5 text-sm text-[#00105B]/70">
          Set up a private company workspace with isolated data protection, encrypted spreadsheets, and only the modules your team needs.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-[#B4232C]/25 bg-[#B4232C]/8 px-3.5 py-2.5 text-xs font-medium text-[#B4232C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="block text-xs font-medium text-[#00105B]/80">Company name</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Padma Logistics Ltd"
                className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#00105B]/80">
                Business / Warehouse Type (can be changed anytime in Settings)
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
              >
                {INDUSTRY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#00105B]/80">Owner Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Tariq Rahman"
                  className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#00105B]/80">
                  Contact Phone (shown on printed memos)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801711-000000"
                  className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#00105B]/80">Work email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tariq@padmalogistics.com"
                className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#00105B]/80">Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[14px] border border-[#00105B]/12 bg-[#FCF9EC]/75 p-5 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Select operational modules</h2>
                <span className="font-mono text-xs text-[#6061B6]">{selectedModules.length} enabled</span>
              </div>
              <p className="mt-1 text-xs text-[#00105B]/65">
                You can change enabled modules anytime from workspace settings.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {MODULE_OPTIONS.map((mod) => {
                  const active = selectedModules.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModule(mod.id)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[#6061B6] bg-[#00105B] text-[#FCF9EC]"
                          : "border-[#00105B]/15 bg-white text-[#00105B]/75 hover:border-[#6061B6]"
                      }`}
                    >
                      <span>{mod.label}</span>
                      {active && <Check className="h-3.5 w-3.5 text-[#C9B5E0]" strokeWidth={2} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <PhysicsButton type="submit" disabled={loading} className="h-11 w-full">
                {loading ? "Provisioning workspace..." : "Create workspace & enter"}
                <ArrowRight className="h-4 w-4" />
              </PhysicsButton>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
