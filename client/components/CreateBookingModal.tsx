"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { ApiClientError, createBooking } from "@/lib/api";
import type { BookingDTO } from "@/lib/types";
import { useToast } from "./ToastProvider";

const COMMON_PUJAS = [
  "Rudrabhishek",
  "Satyanarayan Katha",
  "Navgraha Shanti",
  "Maha Mrityunjaya Jaap",
  "Lakshmi Puja",
  "Ganesh Puja",
  "Griha Pravesh Puja",
] as const;

const QUICK_AMOUNTS = [1100, 2100, 3100, 5100, 11000, 21000] as const;

interface CreateBookingModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (booking: BookingDTO) => void;
}

export function CreateBookingModal({
  open,
  onClose,
  onCreated,
}: CreateBookingModalProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [devoteeName, setDevoteeName] = useState("");
  const [phone, setPhone] = useState("+91 ");
  const [pujaName, setPujaName] = useState<string>(COMMON_PUJAS[0]);
  const [pujaDate, setPujaDate] = useState(todayIso);
  const [amount, setAmount] = useState("5100");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { showToast } = useToast();

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const parsedAmount = Number.parseInt(amount, 10);
      const { booking } = await createBooking({
        devoteeName: devoteeName.trim(),
        phone: phone.trim(),
        pujaName: pujaName.trim(),
        pujaDate,
        amount: parsedAmount,
      });

      showToast({
        type: "success",
        title: `Created booking ${booking.bookingId}`,
        description: `${booking.devoteeName} · ${booking.pujaName} (Pending)`,
      });

      setDevoteeName("");
      setPhone("+91 ");
      setPujaName(COMMON_PUJAS[0]);
      setPujaDate(todayIso);
      setAmount("5100");
      onCreated(booking);
      onClose();
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Failed to create booking.";
      setFormError(msg);
      showToast({
        type: "error",
        title: "Could not create booking",
        description: msg,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create new puja booking"
    >
      <div
        className="fixed inset-0 bg-maroon-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-cream-300 bg-cream-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-cream-200 px-5 py-4">
          <div>
            <h2 className="font-serif text-lg font-bold text-maroon-950">
              New Puja Booking
            </h2>
            <p className="text-xs text-[#6B4E50]">
              Bookings begin in Pending status (no WhatsApp message sent yet).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6B4E50] hover:bg-cream-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          {formError ? (
            <div className="rounded-xl border border-maroon-200 bg-maroon-50 px-3.5 py-2.5 text-xs font-medium text-maroon-900">
              {formError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="devoteeName"
              className="block text-xs font-semibold text-maroon-900"
            >
              Devotee Full Name
            </label>
            <input
              id="devoteeName"
              type="text"
              required
              minLength={2}
              placeholder="e.g. Anurag Deshpande"
              value={devoteeName}
              onChange={(e) => setDevoteeName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="phone"
                className="block text-xs font-semibold text-maroon-900"
              >
                WhatsApp Phone
              </label>
              <input
                id="phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
              />
            </div>

            <div>
              <label
                htmlFor="pujaDate"
                className="block text-xs font-semibold text-maroon-900"
              >
                Puja Date
              </label>
              <input
                id="pujaDate"
                type="date"
                required
                value={pujaDate}
                onChange={(e) => setPujaDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pujaName"
              className="block text-xs font-semibold text-maroon-900"
            >
              Puja / Seva
            </label>
            <input
              id="pujaName"
              list="puja-options"
              required
              value={pujaName}
              onChange={(e) => setPujaName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
            />
            <datalist id="puja-options">
              {COMMON_PUJAS.map((puja) => (
                <option key={puja} value={puja} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="amount"
              className="block text-xs font-semibold text-maroon-900"
            >
              Dakshina Amount (INR ₹)
            </label>
            <input
              id="amount"
              type="number"
              required
              min={101}
              max={500000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-maroon-950 outline-none transition focus:border-saffron-500 focus:ring-2 focus:ring-saffron-200"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    Number(amount) === preset
                      ? "border-saffron-500 bg-saffron-100 text-saffron-900"
                      : "border-cream-300 bg-white text-[#6B4E50] hover:border-saffron-300"
                  }`}
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-cream-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-cream-300 bg-white px-4 py-2 text-sm font-semibold text-[#5D4245] hover:bg-cream-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-saffron-600 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Create Booking</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
