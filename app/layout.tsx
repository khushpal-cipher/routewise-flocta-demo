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
          Dashboard numbers are SIMULATED (300 generated sessions, quality scores illustrative). The &quot;Try a different model&quot; panels inside each session are REAL calls to the Flocta staging API: left answer recorded once, right one runs live. Try a task tab uses free providers (Groq / Gemini / NVIDIA). Calls are small and rate limited.
        </div>
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center sm:gap-6">
            <Link href="/" className="flex items-center gap-2 h-14">
              <span className="inline-block w-6 h-6 rounded-md bg-brand-600" aria-hidden />
              <span className="font-semibold tracking-tight">RouteWise</span>
              <span className="text-[10px] text-slate-400 border border-slate-200 rounded px-1 py-0.5 ml-1">demo</span>
            </Link>
            <nav className="order-last sm:order-none w-[calc(100%+2rem)] sm:w-auto flex text-sm text-slate-600 border-t border-slate-100 sm:border-0 -mx-4 sm:mx-0 px-2 sm:px-0 sm:gap-4">
              <Link href="/" className="flex-1 sm:flex-none text-center py-3 sm:py-0 hover:text-slate-900">Overview</Link>
              <Link href="/sessions/" className="flex-1 sm:flex-none text-center py-3 sm:py-0 hover:text-slate-900">Sessions</Link>
              <Link href="/try/" className="flex-1 sm:flex-none text-center py-3 sm:py-0 hover:text-slate-900 font-medium text-brand-600">Try a task</Link>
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
