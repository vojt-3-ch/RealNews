export function RightRail() {
  return (
    <aside className="hidden w-72 shrink-0 border-l bg-background/60 pb-6 pt-4 xl:block">
      <div className="space-y-6 px-4">
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Trendy teď
          </h2>
          <div className="space-y-2 text-sm">
            <p className="cursor-pointer text-muted-foreground hover:text-foreground">
              Zatím žádné trendy – pravda se teprve probouzí.
            </p>
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Doporučujeme
          </h2>
          <div className="space-y-2 text-sm">
            <p className="cursor-pointer text-muted-foreground hover:text-foreground">
              Spusťte CHAOS MODE pro první dávku „zpravodajství“.
            </p>
          </div>
        </section>
      </div>
    </aside>
  );
}

