export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[1600px] animate-pulse space-y-5" aria-label="Carregando página">
      <div className="h-8 w-64 rounded bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, index) => (
          <div key={index} className="h-24 rounded-lg border bg-card" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-72 rounded-lg border bg-card" />
        ))}
      </div>
    </div>
  );
}
