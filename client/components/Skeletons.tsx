export function StatCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-24 animate-pulse rounded-2xl border border-cream-300/70 bg-cream-50 p-4 shadow-warm"
        >
          <div className="h-3 w-20 rounded bg-cream-200" />
          <div className="mt-3 h-7 w-16 rounded bg-cream-200" />
          <div className="mt-2 h-2.5 w-24 rounded bg-cream-200/80" />
        </div>
      ))}
    </div>
  );
}

export function BookingsTableSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center justify-between gap-4 rounded-xl border border-cream-200 bg-cream-50/70 p-4"
        >
          <div className="flex items-center gap-4">
            <div className="h-4 w-16 rounded bg-cream-200" />
            <div className="space-y-2">
              <div className="h-4 w-36 rounded bg-cream-200" />
              <div className="h-3 w-24 rounded bg-cream-200/70" />
            </div>
          </div>
          <div className="hidden h-4 w-28 rounded bg-cream-200 md:block" />
          <div className="hidden h-4 w-20 rounded bg-cream-200 sm:block" />
          <div className="h-6 w-24 rounded-full bg-cream-200" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-24 rounded-2xl bg-cream-200/70" />
      <div className="h-28 rounded-2xl bg-cream-200/60" />
      <div className="h-40 rounded-2xl bg-cream-200/50" />
    </div>
  );
}

export function BubblesSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, idx) => (
        <div
          key={idx}
          className="ml-auto w-full max-w-xl animate-pulse rounded-2xl border border-cream-300/60 bg-cream-50 p-4"
        >
          <div className="flex justify-between gap-3">
            <div className="h-4 w-28 rounded bg-cream-200" />
            <div className="h-4 w-20 rounded-full bg-cream-200" />
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-3.5 w-full rounded bg-cream-200/80" />
            <div className="h-3.5 w-5/6 rounded bg-cream-200/70" />
            <div className="h-3.5 w-2/3 rounded bg-cream-200/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TemplatesSkeleton() {
  return (
    <div className="space-y-5">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="h-64 animate-pulse rounded-2xl border border-cream-300/70 bg-cream-50 p-5"
        >
          <div className="h-5 w-40 rounded bg-cream-200" />
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="h-40 rounded-xl bg-cream-200/70" />
            <div className="h-40 rounded-xl bg-cream-200/50" />
          </div>
        </div>
      ))}
    </div>
  );
}
