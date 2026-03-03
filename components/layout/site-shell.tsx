import { Header } from "@/components/layout/header";
import { LeftSidebar } from "@/components/layout/left-sidebar";
import { RightRail } from "@/components/layout/right-rail";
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
      <div className="flex flex-1">
        <LeftSidebar />
        <main
          className={cn(
            "flex-1 border-border/50 bg-muted/10",
            "px-3 py-4 md:px-6 md:py-6"
          )}
        >
          <div className={cn("mx-auto max-w-6xl", className)}>{children}</div>
        </main>
        <RightRail />
      </div>
    </div>
  );
}

