"use client";

import { Search, Settings } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SettingsSheet } from "@/components/settings/settings-sheet";
import { useSettingsStore } from "@/store/settings";
import { useAppStore } from "@/store/app";
import { toast } from "sonner";

export function Header() {
  const toneLevel = useSettingsStore((s) => s.toneLevel);
  const biasPreset = useSettingsStore((s) => s.biasPreset);
  const bumpFeedNonce = useAppStore((s) => s.bumpFeedNonce);

  async function runChaosMode() {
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
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? "Chaos failed");
      toast.success("CHAOS MODE: nová dávka 'pravdy' je na světě.");
      bumpFeedNonce();
    } catch {
      toast.error("CHAOS MODE selhal. Zkontroluj DB a refresh endpoint.");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="container flex h-16 items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="flex flex-col leading-tight">
            <span className="font-serif text-2xl font-bold tracking-tight">
              TheOnlyRealNews
            </span>
            <span className="text-xs text-muted-foreground">
              Jediné zpravodajství, které říká pravdu
            </span>
          </div>
        </div>
        <div className="hidden flex-1 items-center gap-2 md:flex">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-8 text-sm"
              placeholder="Hledat pravdu…"
              aria-label="Hledat články"
            />
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="destructive"
            className="hidden text-xs font-semibold uppercase tracking-wide md:inline-flex"
            onClick={runChaosMode}
          >
            CHAOS MODE
          </Button>
          <ThemeToggle />
          <SettingsSheet
            trigger={
              <Button variant="ghost" size="icon" aria-label="Otevřít nastavení">
                <Settings className="h-4 w-4" />
              </Button>
            }
          />
        </div>
      </div>
    </header>
  );
}

