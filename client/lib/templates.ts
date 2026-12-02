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
  pujaDate: string;
}

export const SAMPLE_TEMPLATE_VARIABLES: TemplateVariables = {
  devoteeName: "Aarav Sharma",
  pujaName: "Rudrabhishek",
  bookingId: "AS-1042",
  pujaDate: "15 Dec 2026",
};

export function renderTemplatePreview(
  body: string,
  variables: TemplateVariables = SAMPLE_TEMPLATE_VARIABLES
): string {
  const values: Record<TemplatePlaceholder, string> = {
    devoteeName: variables.devoteeName,
    pujaName: variables.pujaName,
    bookingId: variables.bookingId,
    pujaDate: variables.pujaDate,
  };

  return body.replace(
    /\{(devoteeName|pujaName|bookingId|pujaDate)\}/g,
    (_, key: string) => values[key as TemplatePlaceholder]
  );
}
