"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, ShieldCheck, X } from "lucide-react";

import { PhysicsButton } from "@/components/motion/effects";
import { useLang } from "./i18n";

export type PrintableMemoData = {
  kind: "dispatch" | "purchase";
  number: string;
  date: string;
  companyName: string;
  companyIndustry: string;
  warehouseName: string;
  counterpartyLabel: string;
  counterpartyName: string;
  destination?: string;
  status: string;
  approvalStatus?: string;
  notes?: string;
  issuedByName: string;
  issuedByPhone: string;
  issuedByRole: string;
  issuedByDepartment: string;
  items: Array<{
    sku: string;
    name: string;
    quantity: number;
    unitCost?: number;
  }>;
};

export function PrintMemoModal({
  memo,
  onClose,
}: {
  memo: PrintableMemoData | null;
  onClose: () => void;
}) {
  const { lang, tx, tr, num, industryLabel, roleLabel, statusLabel } = useLang();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!memo) return;
    document.body.setAttribute("data-printing-memo", "true");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.removeAttribute("data-printing-memo");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [memo, onClose]);

  if (!memo || !mounted) return null;

  const formattedDate = new Date(memo.date).toLocaleString(lang === "bn" ? "bn-BD" : undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  function handlePrint() {
    document.body.setAttribute("data-printing-memo", "true");
    window.print();
  }

  return createPortal(
    <div
      data-printable-memo-root="true"
      role="dialog"
      aria-modal="true"
      aria-label={`Printable memo ${memo.number}`}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8 print:static print:block print:bg-white print:p-0 print:overflow-visible"
    >
      <div className="w-full max-w-3xl rounded-[18px] border border-[#00105B]/18 bg-white text-[#00105B] shadow-2xl print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        {/* Screen-only action bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00105B]/12 bg-[#FCF9EC] px-6 py-4 rounded-t-[18px] print:hidden">
          <div>
            <div className="text-sm font-semibold">{tx("Print Official Warehouse Memo")}</div>
            <div className="text-xs text-[#00105B]/70">
              {tx("Includes company logistics header and verified staff issuer contact details")}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PhysicsButton onClick={handlePrint}>
              <Printer className="h-4 w-4" strokeWidth={1.5} /> {tx("Print Memo")}
            </PhysicsButton>
            <PhysicsButton variant="ghost" onClick={onClose}>
              <X className="h-4 w-4" strokeWidth={1.5} /> {tx("Close")}
            </PhysicsButton>
          </div>
        </div>

        {/* Printable paper body */}
        <div id="zuvvo-printable-memo" className="p-6 sm:p-10 space-y-6 print:p-2">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#00105B] pb-5 print:flex-nowrap print:break-inside-avoid">
            <div>
              <div className="text-xs font-medium text-[#6061B6]">
                {memo.kind === "dispatch" ? tx("DELIVERY & DISPATCH MEMO") : tx("PURCHASE ORDER MEMO")}
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#00105B]">
                {memo.companyName}
              </h2>
              <div className="mt-1 text-xs text-[#00105B]/75">
                {tx("Business Type")}: {industryLabel(memo.companyIndustry)} · {tx("Warehouse")}: {memo.warehouseName}
              </div>
            </div>
            <div className="text-left sm:text-right print:text-right text-xs space-y-1">
              <div className="font-mono text-base font-semibold text-[#00105B]">{memo.number}</div>
              <div className="text-[#00105B]/75">{tx("Issued Date")}: {formattedDate}</div>
              <div className="inline-block rounded border border-[#00105B]/20 bg-[#FCF9EC] px-2 py-0.5 font-mono uppercase text-[11px]">
                {tx("Status")}: {statusLabel(memo.status)}
                {memo.approvalStatus === "pending_edit" ? tr(" (Edit Pending Approval)", " (এডিট অনুমোদনের অপেক্ষায়)") : ""}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2 print:break-inside-avoid">
            <div className="rounded-xl border border-[#00105B]/15 bg-[#FCF9EC]/55 p-4 text-xs space-y-1">
              <div className="font-medium text-[#00105B]/70">{tx(memo.counterpartyLabel)}</div>
              <div className="text-base font-semibold text-[#00105B]">{memo.counterpartyName}</div>
              {memo.destination && (
                <div className="text-[#00105B]/80">{tx("Delivery Address")}: {memo.destination}</div>
              )}
            </div>

            <div className="rounded-xl border border-[#6061B6]/35 bg-[#C9B5E0]/16 p-4 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#00105B]">
                <ShieldCheck className="h-4 w-4 text-[#6061B6]" strokeWidth={1.5} />
                {tx("Assigned & Issued By")}
              </div>
              <div className="text-sm font-semibold text-[#00105B]">
                {memo.issuedByName || tr("Company Staff", "কোম্পানি কর্মী")}
              </div>
              <div className="text-[#00105B]/80">
                {tr("Role", "পদবি")}: {roleLabel(memo.issuedByRole || "staff")}
                {memo.issuedByDepartment ? ` · ${tr("Department", "বিভাগ")}: ${memo.issuedByDepartment}` : ""}
              </div>
              <div className="font-mono text-xs text-[#00105B]">
                {tx("Contact Number")}: {memo.issuedByPhone || tr("Not set (update in My Profile)", "সেট করা নেই (প্রোফাইলে যোগ করুন)")}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#00105B]/15 print:overflow-visible">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#00105B]/15 bg-[#F4EFE0] text-[#00105B]">
                  <th className="px-4 py-2.5 font-semibold">#</th>
                  <th className="px-4 py-2.5 font-semibold">{tx("Item Code (SKU)")}</th>
                  <th className="px-4 py-2.5 font-semibold">{tx("Product Name")}</th>
                  <th className="px-4 py-2.5 text-right font-semibold">{tx("Quantity")}</th>
                  {memo.items.some((i) => typeof i.unitCost === "number") && (
                    <th className="px-4 py-2.5 text-right font-semibold">{tx("Unit Cost")}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {memo.items.map((item, idx) => (
                  <tr key={`${item.sku}-${idx}`} className="border-b border-[#00105B]/10 last:border-0">
                    <td className="px-4 py-2.5 font-mono tabular-nums">{num(idx + 1)}</td>
                    <td className="px-4 py-2.5 font-mono">{item.sku}</td>
                    <td className="px-4 py-2.5 font-medium">{item.name}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{num(item.quantity)}</td>
                    {memo.items.some((i) => typeof i.unitCost === "number") && (
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {typeof item.unitCost === "number" ? num(item.unitCost.toFixed(2)) : "—"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {memo.notes && (
            <div className="rounded-lg border border-[#00105B]/12 bg-[#FCF9EC]/60 px-4 py-3 text-xs">
              <span className="font-semibold">{tx("Memo Notes")}:</span> {memo.notes}
            </div>
          )}

          <div className="grid gap-6 pt-8 sm:grid-cols-3 print:grid-cols-3 print:break-inside-avoid text-center text-xs text-[#00105B]/75">
            <div className="border-t border-[#00105B]/30 pt-2">
              <div className="font-semibold text-[#00105B]">{memo.issuedByName}</div>
              <div>{tx("Issued By (Account Verified)")}</div>
            </div>
            <div className="border-t border-[#00105B]/30 pt-2">
              <div className="font-semibold text-[#00105B]">{tx("Warehouse Dispatcher")}</div>
              <div>{tx("Checked & Verified")}</div>
            </div>
            <div className="border-t border-[#00105B]/30 pt-2">
              <div className="font-semibold text-[#00105B]">{memo.counterpartyName}</div>
              <div>{tx("Receiver Signature")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
