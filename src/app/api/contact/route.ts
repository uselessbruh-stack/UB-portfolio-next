import { NextResponse } from "next/server";
import { apiError, checkOrigin, HttpError, readJson } from "@/lib/http";
import { contactForm, deliverContact } from "@/lib/contact";
import { readSaved } from "@/lib/store";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const parsed = contactForm.safeParse(await readJson(request, 32000));
    if (!parsed.success)
      throw new HttpError(
        400,
        "Please enter your name, a valid email, and a message of at least 10 characters.",
      );
    if (parsed.data.website) return NextResponse.json({ ok: true });
    const apiKey = process.env.RESEND_API_KEY;
    const accepted = await deliverContact(parsed.data, {
      apiKey,
      from: process.env.CONTACT_FROM_EMAIL,
      to: apiKey
        ? process.env.CONTACT_TO_EMAIL || (await readSaved()).content.profile.email
        : undefined,
      formId: process.env.FORMSPREE_FORM_ID,
    }).catch(() => false);
    if (!accepted)
      throw new HttpError(
        503,
        "I couldn't confirm delivery. Please try again or email me directly.",
      );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
