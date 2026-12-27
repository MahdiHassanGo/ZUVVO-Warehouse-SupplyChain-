"use client";
import { useState } from "react";
import { useLang } from "./i18n";

export const isDepot = (industry?: string) => industry === "Construction Materials (Cement, Rod & Hardware)";
export type Material = { sku: string; name: string; category: string; unit: string };
export function MaterialPresets({ choose }: { choose: (item: Material) => void }) {
  const { tr, num } = useLang();
  const options: Material[] = [
    { sku: "CEM-50", name: tr("Cement 50 kg", "সিমেন্ট ৫০ কেজি"), category: tr("Cement", "সিমেন্ট"), unit: "bag" },
    ...[8, 10, 12, 16, 20].map((size) => ({
      sku: "ROD-" + size,
      name: tr("Steel rod " + size + " mm", "রড " + num(size) + " মিমি"),
      category: tr("Steel rod", "রড"),
      unit: "kg",
    })),
  ];
  return (
    <div className="col-span-full space-y-2 text-sm">
      <p className="font-medium">{tr("Choose a material to fill in the basics", "পণ্যের তথ্য বসাতে ধরন বাছুন")}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((p, i) => (
          <button
            key={p.sku}
            type="button"
            className="cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--surface-tint)] px-3 py-2 hover:border-[var(--accent)]"
            onClick={() => choose(p)}
          >
            {i === 0 ? tr("Cement · 50 kg bag", "সিমেন্ট · ৫০ কেজি বস্তা") : p.name}
          </button>
        ))}
      </div>
      <p className="text-xs leading-5 text-[var(--ink-secondary)]">
        {tr(
          "Add the brand or grade to the name and code. Enter prices per bag for cement and per kg for rods.",
          "নাম ও কোডে ব্র্যান্ড বা গ্রেড যোগ করুন। সিমেন্টের দাম প্রতি বস্তায় ও রডের দাম প্রতি কেজিতে লিখুন।",
        )}
      </p>
    </div>
  );
}

export function QuantityField({
  unit,
  value,
  change,
  signed = false,
}: {
  unit: string;
  value: string;
  change: (s: string) => void;
  signed?: boolean;
}) {
  const { tr, num } = useLang();
  const kg = ["kg", "কেজি"].includes(unit.trim().toLowerCase());
  const [tonnes, setTonnes] = useState(false);
  const [raw, setRaw] = useState("");
  function update(s: string) {
    const normalized = s.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 0x09e6));
    if (tonnes) {
      setRaw(s);
      change(/^-?\d+(\.\d{1,3})?$/.test(normalized) ? String(Math.round(Number(normalized) * 1000)) : "");
    } else change(normalized);
  }
  return (
    <div className="min-w-0 space-y-1">
      <label className="grid gap-1 text-xs font-medium text-[var(--ink-secondary)]">
        {signed ? tr("Quantity change", "মজুদের পরিবর্তন") : tr("Quantity", "পরিমাণ")} (
        {tonnes ? tr("tonnes", "টন") : unit})
        <input
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          required
          inputMode={signed ? "text" : tonnes ? "decimal" : "numeric"}
          pattern={(signed ? "-?" : "") + "[0-9০-৯]+" + (tonnes ? "([.][0-9০-৯]{1,3})?" : "")}
          value={tonnes ? raw : value}
          onChange={(e) => update(e.target.value)}
          placeholder="0"
        />
      </label>
      {kg && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            className="cursor-pointer py-1 text-[var(--accent)] underline"
            onClick={() => {
              setTonnes(!tonnes);
              setRaw("");
              change("");
            }}
          >
            {tonnes ? tr("Enter kg", "কেজিতে লিখুন") : tr("Enter tonnes", "টনে লিখুন")}
          </button>
          {tonnes && <span>{value ? num(value) + " kg" : tr("1 tonne = 1,000 kg", "১ টন = ১,০০০ কেজি")}</span>}
        </div>
      )}
    </div>
  );
}
