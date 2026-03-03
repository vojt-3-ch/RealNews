"use client";

import { Search, Settings, Menu, X, Loader2, Zap, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SettingsSheet } from "@/components/settings/settings-sheet";
import { useSettingsStore } from "@/store/settings";
import { useAppStore } from "@/store/app";
import { toast } from "sonner";
import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function Header() {
  const toneLevel = useSettingsStore((s) => s.toneLevel);
  const biasPreset = useSettingsStore((s) => s.biasPreset);
  const bumpFeedNonce = useAppStore((s) => s.bumpFeedNonce);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const [chaosLoading, setChaosLoading] = useState(false);
  
  // Get initial search value from URL
  const initialSearch = searchParams.get("q") || "";
  const [searchValue, setSearchValue] = useState(initialSearch);

  // Debounce search - 300ms delay
  const debounceSearch = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (value: string) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          const params = new URLSearchParams(searchParams.toString());
          if (value.trim()) {
            params.set("q", value.trim());
          } else {
            params.delete("q");
          }
          // Reset to first page when searching
          params.delete("cursor");
          router.push(`/?${params.toString()}`);
        }, 300);
      };
    })(),
    [searchParams, router]
  );

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    debounceSearch(value);
  };

  // Sync search value with URL params when they change externally
  useEffect(() => {
    const urlSearch = searchParams.get("q") || "";
    if (urlSearch !== searchValue) {
      setSearchValue(urlSearch);
    }
  }, [searchParams]);

  async function runChaosMode() {
    if (chaosLoading) return;
    
    setChaosLoading(true);
    
    // Show loading toast
    const loadingToastId = toast.loading("Generuji 15 nových pravd...", {
      duration: Infinity,
    });
    
    try {
      const res = await fetch("/api/chaos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          count: 12,
          settings: { toneLevel, biasPreset }
        })
      });
      const json = await res.json();
      
      // Dismiss loading toast
      toast.dismiss(loadingToastId);
      
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? "Chaos failed");
      
      // Show success toast
      toast.success("🎉 CHAOS MODE dokončeno! 15 nových 'pravd' je na světě.", {
        duration: 5000,
      });
      bumpFeedNonce();
    } catch (error) {
      // Dismiss loading toast if still present
      toast.dismiss(loadingToastId);
      
      toast.error("❌ CHAOS MODE selhal. Zkontroluj DB a refresh endpoint.", {
        duration: 5000,
      });
    } finally {
      setChaosLoading(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
      <div className="container mx-auto flex h-20 items-center gap-4 px-4">
        {/* Logo Section */}
        <div className="flex flex-col">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-white md:text-3xl">
            <span className="text-red-500">TheOnly</span>
            <span className="text-amber-500">RealNews</span>
          </h1>
          <p className="text-xs text-slate-400 md:text-sm">
            Jediné pravdivé zprávy • Protože ostatní lžou
          </p>
        </div>

        {/* Desktop Search */}
        <div className="hidden flex-1 items-center justify-center gap-2 md:flex lg:ml-8">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <Input
              className="border-slate-700 bg-slate-900/50 pl-8 text-sm text-slate-200 placeholder:text-slate-500 focus:border-red-500 focus:ring-red-500/20"
              placeholder="Hledat pravdu…"
              aria-label="Hledat články"
              value={searchValue}
              onChange={handleSearchChange}
            />
          </div>
        </div>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            onClick={runChaosMode}
            disabled={chaosLoading}
            className={`
              group relative inline-flex items-center gap-2 rounded-lg px-4 py-2.5
              font-bold uppercase tracking-wider text-white
              transition-all duration-200 ease-out
              ${chaosLoading 
                ? 'cursor-not-allowed bg-red-900/50 opacity-70' 
                : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 shadow-[0_0_20px_rgba(220,38,38,0.4)] hover:shadow-[0_0_30px_rgba(220,38,38,0.6)]'
              }
            `}
            aria-label={chaosLoading ? "Generuji chaos..." : "Spustit CHAOS MODE"}
          >
            {/* Glow effect */}
            {!chaosLoading && (
              <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-red-500/20 to-amber-500/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            )}
            
            {/* Icon */}
            {chaosLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4 transition-transform group-hover:scale-125" />
            )}
            
            {/* Text */}
            <span className="text-xs">
              {chaosLoading ? 'GENERUJI...' : 'CHAOS MODE'}
            </span>
            
            {/* Sparkle decoration */}
            {!chaosLoading && (
              <Sparkles className="absolute -right-1 -top-1 h-3 w-3 text-amber-400 opacity-0 transition-opacity group-hover:opacity-100 animate-pulse" />
            )}
          </button>
          
          <ThemeToggle />
          <SettingsSheet
            trigger={
              <Button 
                variant="ghost" 
                size="icon" 
                aria-label="Otevřít nastavení"
                className="text-slate-300 hover:text-white hover:bg-slate-800"
              >
                <Settings className="h-4 w-4" />
              </Button>
            }
          />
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
            {/* Mobile Search */}
            <div className="mb-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                <Input
                  className="border-slate-700 bg-slate-900/50 pl-8 text-sm text-slate-200 placeholder:text-slate-500 focus:border-red-500 focus:ring-red-500/20"
                  placeholder="Hledat pravdu…"
                  aria-label="Hledat články"
                  value={searchValue}
                  onChange={handleSearchChange}
                />
              </div>
            </div>
            
            {/* Mobile Actions */}
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  runChaosMode();
                  setMobileMenuOpen(false);
                }}
                disabled={chaosLoading}
                className={`
                  group relative flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3
                  font-bold uppercase tracking-wider text-white
                  transition-all duration-200 ease-out
                  ${chaosLoading 
                    ? 'cursor-not-allowed bg-red-900/50 opacity-70' 
                    : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 shadow-[0_0_20px_rgba(220,38,38,0.4)] hover:shadow-[0_0_30px_rgba(220,38,38,0.6)]'
                  }
                `}
                aria-label={chaosLoading ? "Generuji chaos..." : "Spustit CHAOS MODE"}
              >
                {/* Glow effect */}
                {!chaosLoading && (
                  <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-red-500/20 to-amber-500/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                )}
                
                {/* Icon */}
                {chaosLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Zap className="h-5 w-5 transition-transform group-hover:scale-125" />
                )}
                
                {/* Text */}
                <span className="text-sm">
                  {chaosLoading ? 'GENERUJI...' : 'CHAOS MODE'}
                </span>
                
                {/* Sparkle decoration */}
                {!chaosLoading && (
                  <Sparkles className="absolute right-3 top-2 h-4 w-4 text-amber-400 opacity-0 transition-opacity group-hover:opacity-100 animate-pulse" />
                )}
              </button>
              
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                <span className="text-sm text-slate-300">Režim</span>
                <ThemeToggle />
              </div>
              
              <SettingsSheet
                trigger={
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800"
                    aria-label="Otevřít nastavení"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Nastavení
                  </Button>
                }
              />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
