"use client";

import { useSettingsStore } from "@/store/settings";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { PushControls } from "@/components/push/push-controls";

export function SettingsSheet({ trigger }: { trigger: React.ReactNode }) {
  const toneLevel = useSettingsStore((s) => s.toneLevel);
  const refreshSeconds = useSettingsStore((s) => s.refreshSeconds);
  const biasPreset = useSettingsStore((s) => s.biasPreset);
  const setToneLevel = useSettingsStore((s) => s.setToneLevel);
  const setRefreshSeconds = useSettingsStore((s) => s.setRefreshSeconds);
  const setBiasPreset = useSettingsStore((s) => s.setBiasPreset);

  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Nastavení</SheetTitle>
          <SheetDescription>
            Ovládáš jen intenzitu absurdity – UI zůstává seriózní.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-7">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Intenzita absurdity</Label>
              <span className="text-sm text-muted-foreground">{toneLevel}/10</span>
            </div>
            <Slider
              value={[toneLevel]}
              min={1}
              max={10}
              step={1}
              onValueChange={(v) => setToneLevel(v[0] ?? 8)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Auto-refresh</Label>
              <span className="text-sm text-muted-foreground">
                {Math.round(refreshSeconds / 60)} min
              </span>
            </div>
            <Slider
              value={[refreshSeconds]}
              min={300}
              max={1800}
              step={300}
              onValueChange={(v) => setRefreshSeconds(v[0] ?? 600)}
            />
            <p className="text-xs text-muted-foreground">
              Refresh běží jen když máš otevřenou stránku.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Bias preset</Label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["mix", "Mix"],
                  ["cz", "ČR (úřady)"],
                  ["eu", "EU (byrokracie)"],
                  ["space", "Vesmír"],
                  ["corp", "Korporát"]
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  variant={biasPreset === id ? "default" : "outline"}
                  className="justify-start"
                  onClick={() => setBiasPreset(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button
              variant="secondary"
              onClick={() => toast.success("Uloženo. Pravda se přenastavila.")}
            >
              Hotovo
            </Button>
          </div>

          <div className="pt-2">
            <PushControls />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

