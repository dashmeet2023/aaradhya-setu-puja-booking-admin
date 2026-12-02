import Link from "next/link";
import { AlertTriangle, CheckCheck, Phone } from "lucide-react";
import { formatDate, formatTime } from "@/lib/format";
import type { NotifiableStatus } from "@/lib/workflow";
import { StatusBadge } from "./StatusBadge";

interface WhatsAppBubbleProps {
  message: string;
  recipientPhone: string;
  status: NotifiableStatus;
  deliveryStatus: "sent" | "failed";
  createdAt?: string;
  bookingId?: string;
  showBookingLink?: boolean;
  previewLabel?: string;
}

/**
 * Safely renders WhatsApp *bold* syntax into <strong> elements without dangerouslySetInnerHTML.
 */
function renderFormattedLine(line: string, lineKey: number) {
  const segments = line.split(/(\*[^*]+\*)/g);
  return (
    <span key={lineKey}>
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("*") && segment.endsWith("*") && segment.length > 2) {
          return (
            <strong key={segIdx} className="font-semibold text-[#111B21]">
              {segment.slice(1, -1)}
            </strong>
          );
        }
        return <span key={segIdx}>{segment}</span>;
      })}
    </span>
  );
}

export function WhatsAppBubble({
  message,
  recipientPhone,
  status,
  deliveryStatus,
  createdAt,
  bookingId,
  showBookingLink = false,
  previewLabel,
}: WhatsAppBubbleProps) {
  const lines = message.split("\n");

  return (
    <div className="flex flex-col items-end">
      {/* Metadata bar above bubble */}
      <div className="mb-1.5 flex flex-wrap items-center justify-end gap-2 text-xs text-[#5E4749]">
        {bookingId ? (
          showBookingLink ? (
            <Link
              href={`/bookings/${encodeURIComponent(bookingId)}`}
              className="font-mono text-xs font-bold text-maroon-800 underline decoration-saffron-400 underline-offset-2 transition hover:text-saffron-700"
            >
              {bookingId}
            </Link>
          ) : (
            <span className="font-mono text-xs font-bold text-maroon-800">
              {bookingId}
            </span>
          )
        ) : null}

        <StatusBadge status={status} />

        <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#544042] ring-1 ring-cream-300/80">
          <Phone className="h-3 w-3 text-emerald-700" />
          {recipientPhone}
        </span>

        {previewLabel ? (
          <span className="rounded-full bg-saffron-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-saffron-800">
            {previewLabel}
          </span>
        ) : null}
      </div>

      {/* WhatsApp outgoing chat bubble */}
      <div className="relative w-full max-w-xl rounded-2xl rounded-tr-sm border border-[#C6E4BE] bg-[#E7F8DF] px-4 py-3 text-[13.5px] leading-relaxed text-[#1F2C33] shadow-sm">
        <div className="space-y-1 whitespace-pre-wrap break-words">
          {lines.map((line, index) => (
            <p key={index} className={line.trim() === "" ? "h-2" : ""}>
              {renderFormattedLine(line, index)}
            </p>
          ))}
        </div>

        <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[11px] text-[#5D7265]">
          {createdAt ? (
            <span>
              {formatDate(createdAt)} · {formatTime(createdAt)}
            </span>
          ) : (
            <span>Just now</span>
          )}
          {deliveryStatus === "sent" ? (
            <span
              className="inline-flex items-center gap-0.5 font-medium text-sky-600"
              title="Delivered (mock WhatsApp)"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span className="sr-only">sent</span>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-0.5 font-medium text-red-600"
              title="Delivery failed"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Failed</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
