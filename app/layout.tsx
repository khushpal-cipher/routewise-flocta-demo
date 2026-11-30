import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "RouteWise - AI router dashboard demo",
  description: "Flocta-style AI routing demo dashboard. All data is simulated.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="bg-amber-50 border-b border-amber-200 text-amber-800 text-xs text-center py-1.5 px-3">
          Simulated data. Prices and quality scores are illustrative, sessions are generated. Demo for discussion only.
        </div>
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-block w-6 h-6 rounded-md bg-brand-600" aria-hidden />
              <span className="font-semibold tracking-tight">RouteWise</span>
              <span className="text-[10px] text-slate-400 border border-slate-200 rounded px-1 py-0.5 ml-1">demo</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm text-slate-600">
              <Link href="/" className="hover:text-slate-900">Overview</Link>
              <Link href="/sessions/" className="hover:text-slate-900">Sessions</Link>
              <Link href="/compare/" className="hover:text-slate-900">Compare</Link>
            </nav>
            <span className="ml-auto text-xs text-slate-400 hidden sm:block">1-30 Nov 2026</span>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
        <footer className="max-w-6xl mx-auto px-4 pb-8 text-xs text-slate-400">
          RouteWise is a demo dashboard in the style of Flocta&apos;s router analytics. Not affiliated with Flocta.
        </footer>
      </body>
    </html>
  );
}
