import type { NotifiableStatus } from "./workflow";

export const TEMPLATE_PLACEHOLDERS = [
  "devoteeName",
  "pujaName",
  "bookingId",
  "pujaDate",
] as const;

export type TemplatePlaceholder = (typeof TEMPLATE_PLACEHOLDERS)[number];

export interface TemplateVariables {
  devoteeName: string;
  pujaName: string;
  bookingId: string;
  pujaDate: Date | string;
}

export interface DefaultTemplateConfig {
  status: NotifiableStatus;
  channel: "whatsapp";
  body: string;
}

export const DEFAULT_TEMPLATES: readonly DefaultTemplateConfig[] = [
  {
    status: "Confirmed",
    channel: "whatsapp",
    body: "Namaste {devoteeName} ji 🙏\n\nYour booking {bookingId} for *{pujaName}* on {pujaDate} is now *Confirmed*. Our panditji is preparing your sankalp details with devotion.\n\n— Team Aaradhya Setu",
  },
  {
    status: "Puja Started",
    channel: "whatsapp",
    body: "Namaste {devoteeName} ji 🪔\n\nAuspicious update! Your *{pujaName}* (Booking {bookingId}) scheduled for {pujaDate} has *Started* at the temple with Vedic mantras and your family sankalp.\n\n— Team Aaradhya Setu",
  },
  {
    status: "Puja Completed",
    channel: "whatsapp",
    body: "Namaste {devoteeName} ji 🌸\n\nYour *{pujaName}* (Booking {bookingId}) on {pujaDate} has been *Completed* smoothly. May divine grace bring peace, health, and prosperity to your home.\n\n— Team Aaradhya Setu",
  },
  {
    status: "Video Available",
    channel: "whatsapp",
    body: "Namaste {devoteeName} ji 🎥✨\n\nThe sacred video recording of your *{pujaName}* (Booking {bookingId}, {pujaDate}) is now *Available*. Watch and download your puja video anytime via your Aaradhya Setu link.\n\n— Team Aaradhya Setu",
  },
] as const;

export const SAMPLE_TEMPLATE_VARIABLES: TemplateVariables = {
  devoteeName: "Aarav Sharma",
  pujaName: "Rudrabhishek",
  bookingId: "AS-1042",
  pujaDate: "15 Dec 2026",
};

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(?:T.*)?$/;

export function formatPujaDateForTemplate(date: Date | string): string {
  if (typeof date === "string" && !ISO_DATE_PATTERN.test(date.trim())) {
    return date.trim();
  }

  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return String(date);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function renderTemplate(
  body: string,
  variables: TemplateVariables
): string {
  const values: Record<TemplatePlaceholder, string> = {
    devoteeName: variables.devoteeName,
    pujaName: variables.pujaName,
    bookingId: variables.bookingId,
    pujaDate: formatPujaDateForTemplate(variables.pujaDate),
  };

  return body.replace(
    /\{(devoteeName|pujaName|bookingId|pujaDate)\}/g,
    (_, key: string) => values[key as TemplatePlaceholder]
  );
}
