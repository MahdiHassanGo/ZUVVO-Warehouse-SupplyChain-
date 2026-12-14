import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZUVVO — Warehouse & Supply Chain Intelligence",
  description:
    "Multi-tenant warehouse operations, Bangla & English spreadsheet intelligence, and transactional inventory control.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-[#6061B6] selection:text-[#FCF9EC]">
        {children}
      </body>
    </html>
  );
}
