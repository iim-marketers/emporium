import type { FormVariant } from "@/lib/submissions";

const endpoints: Record<FormVariant, { url?: string; key?: string }> = {
  enquire: {
    url: process.env.CONTACT_CRM_FORM_URL,
    key: process.env.CONTACT_CRM_FORM_KEY,
  },
  apply: {
    url: process.env.JOB_ENQUIRY_CRM_FORM_URL,
    key: process.env.JOB_ENQUIRY_CRM_FORM_KEY,
  },
};

export async function sendToCrm(
  variant: FormVariant,
  lead: Record<string, string | null | undefined>,
) {
  const { url, key } = endpoints[variant];
  if (!url || !key) {
    console.error(`[crm] ${variant} form URL or key is not set`);
    return false;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-form-key": key },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(
        `[crm] ${variant} lead not saved`,
        res.status,
        await res.text(),
      );
    }
    return res.ok;
  } catch (error) {
    console.error(`[crm] ${variant} lead not saved`, error);
    return false;
  }
}
