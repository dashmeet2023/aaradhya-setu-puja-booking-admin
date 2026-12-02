"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Info,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { TemplatesSkeleton } from "@/components/Skeletons";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { WhatsAppBubble } from "@/components/WhatsAppBubble";
import { ApiClientError, fetchTemplates, updateTemplate } from "@/lib/api";
import { formatDateTime, STATUS_STYLES } from "@/lib/format";
import {
  renderTemplatePreview,
  SAMPLE_TEMPLATE_VARIABLES,
  TEMPLATE_PLACEHOLDERS,
  type TemplatePlaceholder,
} from "@/lib/templates";
import type { NotificationTemplateDTO } from "@/lib/types";
import type { NotifiableStatus } from "@/lib/workflow";

export default function TemplatesPage() {
  const { showToast } = useToast();

  const [templates, setTemplates] = useState<NotificationTemplateDTO[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingStatus, setSavingStatus] = useState<NotifiableStatus | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await fetchTemplates();
      setTemplates(data);
      const initialDrafts: Record<string, string> = {};
      for (const tpl of data) {
        initialDrafts[tpl.status] = tpl.body;
      }
      setDrafts(initialDrafts);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not load notification templates.";
      setError(msg);
      showToast({
        type: "error",
        title: "Failed to load templates",
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  function handleInsertPlaceholder(
    status: NotifiableStatus,
    placeholder: TemplatePlaceholder
  ) {
    const token = `{${placeholder}}`;
    setDrafts((prev) => ({
      ...prev,
      [status]: `${prev[status] ?? ""}${prev[status]?.endsWith(" ") ? "" : " "}${token}`,
    }));
  }

  async function handleSave(status: NotifiableStatus) {
    const body = (drafts[status] ?? "").trim();
    if (body.length < 10) {
      showToast({
        type: "error",
        title: "Template too short",
        description: "Template message must be at least 10 characters long.",
      });
      return;
    }

    setSavingStatus(status);
    try {
      const { template } = await updateTemplate(status, body);
      setTemplates((prev) =>
        prev.map((item) => (item.status === status ? template : item))
      );
      setDrafts((prev) => ({ ...prev, [status]: template.body }));
      showToast({
        type: "success",
        title: `Saved "${status}" template`,
        description:
          "Future bookings moving into this status will use the updated message.",
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not save template.";
      showToast({
        type: "error",
        title: "Save failed",
        description: msg,
      });
    } finally {
      setSavingStatus(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-saffron-700">
          WhatsApp Message Studio
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-maroon-950 sm:text-3xl">
          Notification Templates
        </h1>
        <p className="mt-1 text-sm text-[#6B4E50]">
          Customize WhatsApp messages sent when a booking advances to a new
          status. Changes take effect immediately for subsequent transitions.
        </p>
      </div>

      {/* Info Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gold-500/35 bg-saffron-50/75 p-4 text-xs text-maroon-950 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-saffron-700" />
          <p className="leading-relaxed">
            <strong>Pending</strong> bookings do not send notifications. Every
            other workflow step triggers its template below. Use{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] text-maroon-800">
              *text*
            </code>{" "}
            for WhatsApp bold formatting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TEMPLATE_PLACEHOLDERS.map((placeholder) => (
            <span
              key={placeholder}
              className="rounded-lg border border-saffron-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-saffron-900"
            >
              {`{${placeholder}}`}
            </span>
          ))}
        </div>
      </div>

      {loading ? (
        <TemplatesSkeleton />
      ) : error ? (
        <EmptyState
          icon={Sparkles}
          title="Could not load templates"
          description={error}
          actionLabel="Retry"
          onAction={() => void loadTemplates()}
        />
      ) : (
        <div className="space-y-6">
          {templates.map((template) => {
            const draft = drafts[template.status] ?? template.body;
            const isDirty = draft.trim() !== template.body.trim();
            const isSaving = savingStatus === template.status;
            const livePreview = renderTemplatePreview(
              draft,
              SAMPLE_TEMPLATE_VARIABLES
            );

            return (
              <article
                key={template.status}
                data-testid={`template-card-${template.status}`}
                className="overflow-hidden rounded-2xl border border-cream-300/90 bg-cream-50 shadow-warm"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 bg-white/80 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={template.status} size="md" />
                    <span className="text-xs text-[#6B4E50]">
                      {STATUS_STYLES[template.status].description}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isDirty ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        Unsaved changes
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#7D6163]">
                        Updated {formatDateTime(template.updatedAt)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Editor + Live Preview Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2">
                  {/* Left: Editor */}
                  <div className="flex flex-col justify-between border-b border-cream-200 p-5 lg:border-b-0 lg:border-r">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`template-${template.status}`}
                          className="text-xs font-bold uppercase tracking-wider text-maroon-900"
                        >
                          Message Body
                        </label>
                        <span className="text-[11px] text-[#7D6163]">
                          {draft.length} / 1500 chars
                        </span>
                      </div>

                      <textarea
                        id={`template-${template.status}`}
                        rows={7}
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [template.status]: e.target.value,
                          }))
                        }
                        className="mt-2 w-full rounded-xl border border-cream-300 bg-white p-3.5 text-sm leading-relaxed text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
                      />

                      {/* Clickable Placeholder Chips */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-[#7D6163]">
                          Insert variable:
                        </span>
                        {TEMPLATE_PLACEHOLDERS.map((placeholder) => (
                          <button
                            key={placeholder}
                            type="button"
                            onClick={() =>
                              handleInsertPlaceholder(
                                template.status,
                                placeholder
                              )
                            }
                            className="rounded-lg border border-cream-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-maroon-800 transition hover:border-saffron-400 hover:bg-saffron-50"
                          >
                            +{`{${placeholder}}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-cream-200 pt-4">
                      <button
                        type="button"
                        disabled={!isDirty || isSaving}
                        onClick={() =>
                          setDrafts((prev) => ({
                            ...prev,
                            [template.status]: template.body,
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#5D4245] transition hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Revert</span>
                      </button>

                      <button
                        type="button"
                        disabled={!isDirty || isSaving}
                        onClick={() => void handleSave(template.status)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-saffron-600 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>Save Template</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Live WhatsApp Preview */}
                  <div className="whatsapp-canvas flex flex-col justify-between p-5">
                    <div>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-maroon-900 shadow-sm">
                          Live WhatsApp Preview
                        </span>
                        <span className="text-[11px] font-medium text-[#5A4742]">
                          Sample: {SAMPLE_TEMPLATE_VARIABLES.devoteeName} ·{" "}
                          {SAMPLE_TEMPLATE_VARIABLES.bookingId}
                        </span>
                      </div>

                      <WhatsAppBubble
                        message={livePreview}
                        recipientPhone="+91 98112 45021"
                        status={template.status}
                        deliveryStatus="sent"
                        bookingId={SAMPLE_TEMPLATE_VARIABLES.bookingId}
                        previewLabel="Preview"
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
