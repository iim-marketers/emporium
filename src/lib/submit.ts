"use server";

import { randomBytes } from "crypto";

import config from "@payload-config";
import { after } from "next/server";
import { getPayload } from "payload";

import { signedCvUrl } from "@/collections/cv-links";
import { sendToCrm } from "@/lib/crm";
import { site } from "@/lib/site";

import {
  type FormVariant,
  type SubmitResult,
  type Values,
  validate,
} from "@/lib/submissions";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, 5000) : "";
}

function makeRef() {
  const id = randomBytes(4).readUInt32BE().toString(36).padStart(6, "0");
  return `EMP${id.slice(-6).toUpperCase()}`;
}

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function submitForm(formData: FormData): Promise<SubmitResult> {
  const variant: FormVariant =
    formData.get("variant") === "apply" ? "apply" : "enquire";

  // Honeypot: bots get a fake success and nothing is stored.
  if (text(formData, "website")) return { ok: true, reference: makeRef() };

  const values: Values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    location: text(formData, "location"),
    message: text(formData, "message"),
  };
  const cvEntry = formData.get("cv");
  const cv = cvEntry instanceof File ? cvEntry : null;

  const errors = validate(values, variant, cv);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors,
    };
  }

  const payload = await getPayload({ config });
  const reference = makeRef();
  const data = {
    ...values,
    phone: values.phone.replace(/\D/g, ""),
    reference,
    status: "new" as const,
    source: text(formData, "source") || undefined,
  };
  const crmLead = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: data.message,
    location: data.location,
    reference,
    page: data.source,
  };

  try {
    if (variant === "enquire") {
      await payload.create({
        collection: "enquiries",
        data,
        overrideAccess: true,
      });
      after(() => sendToCrm("enquire", crmLead));
      return { ok: true, reference };
    }

    const extension = cv!.name.toLowerCase().match(/\.[a-z0-9]+$/)![0];
    const filename = `${reference}-${slug(values.name) || "cv"}${extension}`;
    const subject = text(formData, "subject") || undefined;
    const upload = await payload.create({
      collection: "cvs",
      data: {},
      file: {
        data: Buffer.from(await cv!.arrayBuffer()),
        mimetype: cv!.type || "application/octet-stream",
        name: filename,
        size: cv!.size,
      },
      overrideAccess: true,
    });

    try {
      await payload.create({
        collection: "applications",
        data: {
          ...data,
          cv: upload.id,
          subject,
        },
        overrideAccess: true,
      });
    } catch (error) {
      await payload.delete({
        collection: "cvs",
        id: upload.id,
        overrideAccess: true,
      });
      throw error;
    }
    const cvPath = signedCvUrl(upload);
    after(() =>
      sendToCrm("apply", {
        ...crmLead,
        applied_for: subject,
        resume: cvPath ? new URL(cvPath, site.url).toString() : undefined,
      }),
    );
    return { ok: true, reference };
  } catch (error) {
    payload.logger.error({ err: error, variant }, "Form submission failed");
    const fileRejected = (
      error as { data?: { errors?: { path?: string }[] } }
    ).data?.errors?.some((issue) => issue.path === "file");
    return fileRejected
      ? {
          ok: false,
          message:
            "We couldn't read that file. Please attach a PDF or Word document.",
          errors: { cv: "Attach a valid PDF or Word document" },
        }
      : {
          ok: false,
          message: "Something went wrong. Please try again in a moment.",
        };
  }
}
