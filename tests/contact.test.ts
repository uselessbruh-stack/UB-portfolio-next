import assert from "node:assert/strict";
import test from "node:test";
import { contactForm, deliverContact } from "../src/lib/contact.ts";

const message = {
  name: "Alex Example",
  email: "alex@example.org",
  message: "A question about your work.\nThanks!",
};
const direct = { apiKey: "test-key", from: "portfolio@example.org", to: "owner@example.org" };

test("contact rejects malformed senders and drops visitor-controlled routing", () => {
  assert.equal(
    contactForm.safeParse({ ...message, email: "alex@example.org\nBcc: bad@example.org" }).success,
    false,
  );
  assert.equal(contactForm.safeParse({ ...message, name: "Alex\nOther" }).success, false);
  assert.equal(contactForm.safeParse({ ...message, message: "  hello  " }).success, false);
  assert.deepEqual(
    contactForm.parse({ ...message, to: "other@example.org", subject: "override" }),
    message,
  );
});
test("original contact form receives all fields with a reply address", async () => {
  const accepted = await deliverContact(message, {}, async (url, init) => {
    assert.equal(url, "https://formspree.io/f/myzpanov");
    assert.equal(init?.method, "POST");
    assert.equal(new Headers(init?.headers).has("Authorization"), false);
    assert.deepEqual(JSON.parse(String(init?.body)), {
      ...message,
      subject: "New portfolio message from Alex Example",
    });
    return Response.json({ ok: true });
  });
  assert.equal(accepted, true);
});
test("direct delivery sends one plain-text message to the owner and supports reply", async () => {
  let count = 0;
  const result = await deliverContact(
    message,
    { ...direct, formId: "other" },
    async (url, init) => {
      count++;
      assert.equal(url, "https://api.resend.com/emails");
      assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer test-key");
      const body = JSON.parse(String(init?.body));
      assert.equal(body.reply_to, message.email);
      assert.deepEqual(body.to, [direct.to]);
      assert.equal(body.from, direct.from);
      assert.equal(body.html, undefined);
      assert.equal(body.text, "From: Alex Example\nEmail: alex@example.org\n\n" + message.message);
      return Response.json({ id: "test-accepted" });
    },
  );
  assert.equal(count, 1);
  assert.equal(result, true);
});
test("invalid configuration, rejection and missing receipts cannot report success", async () => {
  const noSend = async () => {
    throw new Error("Must not send");
  };
  assert.equal(await deliverContact(message, { formId: "/bad" }, noSend), false);
  assert.equal(await deliverContact(message, { apiKey: "test" }, noSend), false);
  assert.equal(
    await deliverContact(message, direct, async () =>
      Response.json({ error: "invalid" }, { status: 403 }),
    ),
    false,
  );
  assert.equal(await deliverContact(message, direct, async () => Response.json({})), false);
  assert.equal(await deliverContact(message, {}, async () => Response.json({ ok: false })), false);
});
