import Link from "next/link";
import { SiteShell } from "@/components/layout/site-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="font-serif text-2xl font-bold tracking-tight">Článek nenalezen</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Tohle vypadá, že pravda někam utekla. Zkus se vrátit na hlavní feed.
        </p>
        <Button asChild>
          <Link href="/">Zpět na feed</Link>
        </Button>
      </div>
    </SiteShell>
  );
}

