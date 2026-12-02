import { describe, expect, it } from "vitest";
import {
  DEFAULT_TEMPLATES,
  formatPujaDateForTemplate,
  renderTemplate,
  SAMPLE_TEMPLATE_VARIABLES,
} from "./templates";

describe("template renderer", () => {
  it("replaces all four placeholders cleanly", () => {
    const body =
      "Namaste {devoteeName} ji! Booking {bookingId} for {pujaName} on {pujaDate} is confirmed.";
    const rendered = renderTemplate(body, {
      devoteeName: "Priya Deshmukh",
      pujaName: "Satyanarayan Katha",
      bookingId: "AS-1002",
      pujaDate: "15 Dec 2026",
    });

    expect(rendered).toBe(
      "Namaste Priya Deshmukh ji! Booking AS-1002 for Satyanarayan Katha on 15 Dec 2026 is confirmed."
    );
  });

  it("replaces repeated placeholders throughout a multi-line message", () => {
    const body =
      "Hello {devoteeName},\nRef: {bookingId}\nThank you {devoteeName} ({bookingId}).";
    const rendered = renderTemplate(body, SAMPLE_TEMPLATE_VARIABLES);

    expect(rendered).toBe(
      "Hello Aarav Sharma,\nRef: AS-1042\nThank you Aarav Sharma (AS-1042)."
    );
  });

  it("formats Date instances and ISO strings consistently for India timezone", () => {
    const isoDate = "2026-12-15T06:00:00.000Z";
    const dateObj = new Date(isoDate);

    const formattedFromDate = formatPujaDateForTemplate(dateObj);
    const formattedFromIso = formatPujaDateForTemplate(isoDate);

    expect(formattedFromDate).toBe("15 Dec 2026");
    expect(formattedFromIso).toBe("15 Dec 2026");

    const rendered = renderTemplate("Puja on {pujaDate}", {
      ...SAMPLE_TEMPLATE_VARIABLES,
      pujaDate: dateObj,
    });
    expect(rendered).toBe("Puja on 15 Dec 2026");
  });

  it("preserves unknown tokens and WhatsApp formatting characters", () => {
    const body =
      "Namaste *{devoteeName}* 🙏 — {unknownToken} | Booking {bookingId}";
    const rendered = renderTemplate(body, SAMPLE_TEMPLATE_VARIABLES);

    expect(rendered).toBe(
      "Namaste *Aarav Sharma* 🙏 — {unknownToken} | Booking AS-1042"
    );
  });

  it("renders all 4 default templates without leftover known placeholders", () => {
    expect(DEFAULT_TEMPLATES).toHaveLength(4);
    for (const template of DEFAULT_TEMPLATES) {
      const rendered = renderTemplate(template.body, SAMPLE_TEMPLATE_VARIABLES);
      expect(rendered).not.toMatch(
        /\{(devoteeName|pujaName|bookingId|pujaDate)\}/
      );
      expect(rendered).toContain(SAMPLE_TEMPLATE_VARIABLES.devoteeName);
      expect(rendered).toContain(SAMPLE_TEMPLATE_VARIABLES.pujaName);
      expect(rendered).toContain(SAMPLE_TEMPLATE_VARIABLES.bookingId);
    }
  });
});
