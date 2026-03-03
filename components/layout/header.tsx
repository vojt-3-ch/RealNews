"use client";

import { Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
      <div className="container mx-auto flex h-20 items-center gap-4 px-4">
        {/* Logo Section */}
        <div className="flex flex-col">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-white md:text-3xl">
            <span className="text-red-500">TheOnly</span>
            <span className="text-amber-500">RealNews</span>
          </h1>
          <div className="flex items-center gap-2">
            <p className="text-xs text-slate-400 md:text-sm">
              Jediné pravdivé zprávy • Protože ostatní lžou
            </p>
            <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white animate-pulse">
              🔥 CHAOS MODE AKTIVNÍ 24/7
            </span>
          </div>
        </div>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex ml-auto">
          <ThemeToggle />
        </div>

        {/* Mobile Menu Button */}
        <button
          className="flex items-center justify-center p-2 text-slate-300 hover:text-white md:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? "Zavřít menu" : "Otevřít menu"}
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-slate-950 md:hidden">
          <div className="container px-4 py-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                <span className="text-sm text-slate-300">Režim</span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
