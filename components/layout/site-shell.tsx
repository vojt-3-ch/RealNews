import { Header } from "@/components/layout/header";
import { cn } from "@/lib/utils";

export function SiteShell({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main
        className={cn(
          "flex-1 border-border/50 bg-muted/10",
          "px-3 py-4 md:px-6 md:py-6"
        )}
      >
        <div className={cn("mx-auto max-w-6xl", className)}>{children}</div>
      </main>
      <footer className="border-t border-slate-800 bg-slate-950 py-6 text-center text-sm text-slate-400">
        <div className="container mx-auto px-4">
          <p>© 2024 TheOnlyRealNews • Jediné pravdivé zprávy • Protože ostatní lžou</p>
        </div>
      </footer>
    </div>
  );
}
