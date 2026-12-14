"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { apiFetch, ApiError, setStoredTokens } from "@/lib/api";
import { PhysicsButton } from "@/components/motion/effects";
import { ZuvvoLogo } from "@/components/ui/ZuvvoLogo";

type LoginRes = {
  access_token: string;
  refresh_token: string;
  mfa_required: boolean;
  challenge_token?: string | null;
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (challengeToken) {
        const res = await apiFetch<LoginRes>("/api/auth/mfa/verify", {
          method: "POST",
          body: JSON.stringify({ challenge_token: challengeToken, code: mfaCode }),
        });
        setStoredTokens(res.access_token, res.refresh_token);
        router.push("/app");
        return;
      }

      const res = await apiFetch<LoginRes>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.mfa_required && res.challenge_token) {
        setChallengeToken(res.challenge_token);
        return;
      }
      setStoredTokens(res.access_token, res.refresh_token);
      router.push("/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="zuvvo-grid-bg flex min-h-screen flex-col justify-center bg-[#FCF9EC] px-4 py-12 text-[#00105B]">
      <div className="mx-auto w-full max-w-md rounded-[18px] border border-[#00105B]/15 bg-white p-8 shadow-sm">
        <Link href="/">
          <ZuvvoLogo />
        </Link>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight">
          {challengeToken ? "Enter authenticator code" : "Sign in to ZUVVO"}
        </h1>
        <p className="mt-1.5 text-sm text-[#00105B]/70">
          {challengeToken
            ? "Two-factor authentication is enabled on your account."
            : "Sign in to manage your company's inventory, orders, and warehouses."}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-[#B4232C]/25 bg-[#B4232C]/8 px-3.5 py-2.5 text-xs font-medium text-[#B4232C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!challengeToken ? (
            <>
              <div>
                <label className="block text-xs font-medium text-[#00105B]/80">Work email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ops@company.com"
                  className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#00105B]/80">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#00105B]/80">
                <ShieldCheck className="h-4 w-4 text-[#6061B6]" /> 6-digit verification code
              </label>
              <input
                type="text"
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="123456"
                className="mt-1.5 w-full rounded-[10px] border border-[#00105B]/18 bg-[#FCF9EC]/60 px-3.5 py-2.5 font-mono text-base tracking-widest"
              />
            </div>
          )}

          <PhysicsButton type="submit" disabled={loading} className="w-full h-11">
            {loading ? "Signing in..." : challengeToken ? "Verify code" : "Sign in"}
            <ArrowRight className="h-4 w-4" />
          </PhysicsButton>
        </form>

        <p className="mt-6 text-center text-xs text-[#00105B]/70">
          New company?{" "}
          <Link href="/register" className="font-medium text-[#6061B6] hover:underline">
            Register workspace
          </Link>
        </p>
        <p className="mt-2 text-center text-[11px] text-[#00105B]/55">
          ZUVVO platform operator?{" "}
          <Link href="/superadmin" className="underline hover:text-[#00105B]">
            Super Admin Support Console
          </Link>
        </p>
      </div>
    </main>
  );
}
