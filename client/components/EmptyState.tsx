import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-cream-400/80 bg-cream-50/70 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron-100 text-saffron-700">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-serif text-lg font-semibold text-maroon-900">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6B4E50]">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center rounded-xl bg-saffron-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-saffron-600"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
