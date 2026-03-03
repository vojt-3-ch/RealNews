"use client";

import { create } from "zustand";

type AppState = {
  feedNonce: number;
  bumpFeedNonce: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  feedNonce: 0,
  bumpFeedNonce: () => set((s) => ({ feedNonce: s.feedNonce + 1 }))
}));

