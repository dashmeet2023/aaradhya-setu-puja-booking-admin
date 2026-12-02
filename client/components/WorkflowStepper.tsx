import { Check } from "lucide-react";
import { STATUS_STYLES } from "@/lib/format";
import {
  BOOKING_STATUSES,
  getStatusIndex,
  type BookingStatus,
} from "@/lib/workflow";

interface WorkflowStepperProps {
  currentStatus: BookingStatus;
}

export function WorkflowStepper({ currentStatus }: WorkflowStepperProps) {
  const currentIndex = getStatusIndex(currentStatus);

  return (
    <div className="rounded-2xl border border-cream-300/80 bg-cream-50 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-maroon-800/80">
          Ritual Workflow Progress
        </p>
        <span className="text-xs font-medium text-[#6B4E50]">
          Step {currentIndex + 1} of {BOOKING_STATUSES.length}
        </span>
      </div>

      {/* Horizontal Stepper for sm+ */}
      <ol className="hidden sm:grid sm:grid-cols-5 sm:gap-2">
        {BOOKING_STATUSES.map((status, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFinalCompleted =
            isCurrent && index === BOOKING_STATUSES.length - 1;

          return (
            <li key={status} className="relative flex flex-col items-center">
              {index < BOOKING_STATUSES.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={`absolute left-[calc(50%+16px)] right-[calc(-50%+16px)] top-4 h-0.5 transition-colors ${
                    index < currentIndex ? "bg-saffron-500" : "bg-cream-300"
                  }`}
                />
              ) : null}

              <div
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                  isCompleted || isFinalCompleted
                    ? "border-saffron-500 bg-saffron-500 text-white shadow-sm"
                    : isCurrent
                      ? "border-maroon-700 bg-maroon-700 text-white ring-4 ring-saffron-200/80"
                      : "border-cream-300 bg-white text-[#8B6F71]"
                }`}
              >
                {isCompleted || isFinalCompleted ? (
                  <Check className="h-4 w-4 stroke-[2.5]" />
                ) : (
                  index + 1
                )}
              </div>

              <span
                className={`mt-2 text-center text-[11px] leading-tight ${
                  isCurrent
                    ? "font-bold text-maroon-900"
                    : isCompleted
                      ? "font-semibold text-saffron-800"
                      : "font-medium text-[#8B6F71]"
                }`}
              >
                {STATUS_STYLES[status].shortLabel}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Vertical Stepper for narrow mobile screens */}
      <ol className="space-y-2.5 sm:hidden">
        {BOOKING_STATUSES.map((status, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFinalCompleted =
            isCurrent && index === BOOKING_STATUSES.length - 1;

          return (
            <li key={status} className="flex items-center gap-3">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                  isCompleted || isFinalCompleted
                    ? "border-saffron-500 bg-saffron-500 text-white"
                    : isCurrent
                      ? "border-maroon-700 bg-maroon-700 text-white ring-4 ring-saffron-200/70"
                      : "border-cream-300 bg-white text-[#8B6F71]"
                }`}
              >
                {isCompleted || isFinalCompleted ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                ) : (
                  index + 1
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs ${
                    isCurrent
                      ? "font-bold text-maroon-900"
                      : isCompleted
                        ? "font-semibold text-saffron-800"
                        : "text-[#8B6F71]"
                  }`}
                >
                  {status}
                </p>
              </div>
              {isCurrent ? (
                <span className="rounded-full bg-saffron-100 px-2 py-0.5 text-[10px] font-semibold text-saffron-800">
                  Current
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
