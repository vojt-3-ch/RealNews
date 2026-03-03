"use client";

import { cn } from "@/lib/utils";

const CATEGORIES = [
  "Domov",
  "Česko",
  "Svět",
  "Politika",
  "Konspirace",
  "Reptiliáni",
  "Vesmírná agenda",
  "Tajné řády",
  "Ekonomika",
  "Sport",
  "Zábava"
];

export function LeftSidebar() {
  return (
    <aside className="hidden w-56 shrink-0 border-r bg-background/60 pb-4 pt-2 lg:block">
      <nav className="space-y-1 px-3 text-sm">
        <div className="px-2 pb-1 text-xs font-semibold uppercase text-muted-foreground">
          Sekce
        </div>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={cn(
              "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left",
              "text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            )}
          >
            <span>{cat}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}

