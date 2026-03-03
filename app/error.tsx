"use client";

import { SiteShell } from "@/components/layout/site-shell";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="cs">
      <body>
        <SiteShell>
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
            <h1 className="font-serif text-2xl font-bold tracking-tight">
              Něco se pokazilo.
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Aplikace narazila na neočekávanou chybu. Zkuste to prosím znovu.
            </p>
            <Button onClick={reset}>Zkusit znovu načíst pravdu</Button>
            {process.env.NODE_ENV === "development" && (
              <p className="mt-4 text-xs text-muted-foreground">
                {error.message}
              </p>
            )}
          </div>
        </SiteShell>
      </body>
    </html>
  );
}

