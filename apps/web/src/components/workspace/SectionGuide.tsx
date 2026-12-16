"use client";

import React, { useState } from "react";
import { AlertCircle, BookOpen, ChevronUp, Sparkles } from "lucide-react";

import { PhysicsButton } from "@/components/motion/effects";
import { apiFetch } from "@/lib/api";
import type { IndustryProfile, SectionKey } from "./industryProfiles";
import { useLang } from "./i18n";

export function SectionPageHeader({
  profile,
  section,
  title,
  subtitle,
  actions,
  onReload,
  onNotify,
  onNavigate,
}: {
  profile: IndustryProfile;
  section: SectionKey;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  onReload?: () => Promise<void>;
  onNotify?: (msg: string) => void;
  onNavigate?: (tab: string) => void;
}) {
  const { tx, tr, num, industryLabel } = useLang();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const guide = profile.guides[section];

  async function applyDetectedIndustry() {
    setSwitching(true);
    try {
      await apiFetch("/api/tenant/profile", {
        method: "PATCH",
        body: JSON.stringify({ industry: profile.inferredSector }),
      });
      if (onReload) await onReload();
      if (onNotify) onNotify(`Workspace sector updated to ${profile.inferredSector}.`);
    } catch (err) {
      if (onNotify) onNotify(err instanceof Error ? err.message : "Could not update workspace industry");
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title ?? guide.title}</h1>
          <p className="text-sm text-[var(--ink-secondary)]">{subtitle ?? guide.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PhysicsButton
            variant="ghost"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={open ? "border-[var(--accent)] bg-[var(--surface-tint)]" : ""}
          >
            <BookOpen className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
            {tx("How to use this")}
          </PhysicsButton>
          {actions}
        </div>
      </div>

      {profile.mismatchDetected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--accent)]/40 bg-[var(--surface-lavender)] px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
            <div>
              <span className="font-semibold text-[var(--ink)]">
                {tr(
                  `Uploaded Data Looks Like ${profile.inferredSector}`,
                  `আপনার ডাটা দেখে ব্যবসার ধরন মনে হচ্ছে: ${industryLabel(profile.inferredSector)}`
                )}
              </span>
              <span className="ml-1.5 text-[var(--ink-secondary)]">
                {tr(
                  `(detected fields: ${profile.detectedSignals.join(", ")}). Your workspace layout has adapted automatically — you can also save this as your workspace industry.`,
                  `(শনাক্তকৃত কলাম: ${profile.detectedSignals.join(", ")})। ড্যাশবোর্ড অটোমেটিক সেভাবে সাজানো হয়েছে — চাইলে সেভ করে নিতে পারেন।`
                )}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void applyDetectedIndustry()}
              disabled={switching}
              className="rounded-lg bg-[#00105B] px-3 py-1.5 font-medium text-[#FCF9EC] hover:bg-[#0B1F7A] cursor-pointer disabled:opacity-60"
            >
              {switching
                ? tr("Switching...", "পরিবর্তন হচ্ছে...")
                : tr(`Switch to ${profile.inferredSector}`, `${industryLabel(profile.inferredSector)} চালু করুন`)}
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("settings")}
                className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 font-medium cursor-pointer"
              >
                {tx("Settings")}
              </button>
            )}
          </div>
        </div>
      )}

      {open && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.6} />
              <span className="text-xs font-semibold text-[var(--ink)]">{tx("How to use this page")}</span>
              <span className="rounded-full bg-[var(--surface-tint)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
                {profile.badgeLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            >
              {tx("Hide Guide")} <ChevronUp className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-2 border-t border-[var(--border)] pt-3 sm:grid-cols-3">
            {guide.steps.map((step, i) => (
              <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs leading-relaxed">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                  {tr(`Step ${i + 1}`, `ধাপ ${num(i + 1)}`)}
                </div>
                <div className="mt-1 text-[var(--ink)]">{step}</div>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 text-xs text-[var(--ink-secondary)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span>{guide.tip}</span>
          </div>
        </div>
      )}
    </div>
  );
}
