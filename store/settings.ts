"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BiasPreset = "mix" | "cz" | "eu" | "space" | "corp";
export type ViewMode = "grid" | "list";

export type SettingsState = {
  toneLevel: number; // 1–10
  refreshSeconds: number; // 300–1800
  biasPreset: BiasPreset;
  viewMode: ViewMode;
  pushEnabled: boolean;
  setToneLevel: (n: number) => void;
  setRefreshSeconds: (n: number) => void;
  setBiasPreset: (p: BiasPreset) => void;
  toggleViewMode: () => void;
  setPushEnabled: (v: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      toneLevel: 8,
      refreshSeconds: 600,
      biasPreset: "mix",
      viewMode: "grid",
      pushEnabled: false,
      setToneLevel: (n) => set({ toneLevel: Math.max(1, Math.min(10, n)) }),
      setRefreshSeconds: (n) =>
        set({ refreshSeconds: Math.max(300, Math.min(1800, n)) }),
      setBiasPreset: (p) => set({ biasPreset: p }),
      toggleViewMode: () =>
        set({ viewMode: get().viewMode === "grid" ? "list" : "grid" }),
      setPushEnabled: (v) => set({ pushEnabled: v })
    }),
    { name: "theonlyrealnews:settings:v1" }
  )
);

