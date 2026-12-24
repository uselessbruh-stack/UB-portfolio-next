import { z } from "zod";

export const contactForm = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[^\r\n]+$/),
  email: z.string().trim().pipe(z.email().max(200)),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(200).optional(),
});

type DeliverySettings = {
  apiKey?: string;
  from?: string;
  to?: string;
  formId?: string;
};

// Use a single destination, even if both services are configured. Never retry a
// possibly successful request through another provider.
export async function deliverContact(
  { name, email, message }: z.infer<typeof contactForm>,
  { apiKey, from, to, formId = "myzpanov" }: DeliverySettings,
  send = fetch,
) {
  const headers = new Headers({ "Content-Type": "application/json", Accept: "application/json" });
  const subject = "New portfolio message from " + name;
  let endpoint: string;
  let body: string;
  if (apiKey) {
    if (!z.email().safeParse(from).success || !z.email().safeParse(to).success) return false;
    endpoint = "https://api.resend.com/emails";
    headers.set("Authorization", "Bearer " + apiKey);
    body = JSON.stringify({
      from,
      to: [to],
      subject,
      reply_to: email,
      text: ["From: " + name, "Email: " + email, "", message].join("\n"),
    });
  } else {
    if (!/^[a-zA-Z0-9]+$/.test(formId)) return false;
    endpoint = "https://formspree.io/f/" + formId;
    body = JSON.stringify({ name, email, message, subject });
  }
  const response = await send(endpoint, {
    method: "POST",
    headers,
    body,
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  if (!response.ok) return false;
  const result = await response.json();
  return apiKey ? Boolean(result?.id) : result?.ok === true;
}
