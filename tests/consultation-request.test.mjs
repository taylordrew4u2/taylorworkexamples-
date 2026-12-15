import test from "node:test";
import assert from "node:assert/strict";
import { consultationChannels, normalizeConsultationRequest, formatConsultationRequestText } from "../consultation-request-schema.js";
import { createProjectBriefWorker } from "../cloudflare/project-brief/worker.js";

const origin = "https://customtechbuilt4u.com";
const endpoint = `${origin}/api/project-brief`;
const recipient = "admin@customtechbuilt4u.com";
const sender = "planner@planner-mail.customtechbuilt4u.com";

function consultation(overrides = {}) {
  return {
    kind: "consultation", version: 1, submissionId: crypto.randomUUID(),
    startedAt: new Date(Date.now() - 10_000).toISOString(),
    consent: true, honeypot: "", name: "Alex Example",
    preferredChannel: "email", email: "alex@example.test",
    ...overrides,
  };
}

function request(payload, headers = {}) {
  return new Request(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin, "CF-Connecting-IP": "192.0.2.25", ...headers },
    body: JSON.stringify(payload),
  });
}

function setup() {
  const messages = [];
  const env = {
    PROJECT_BRIEF_FROM: sender,
    PROJECT_BRIEF_EMAIL: { async send(message) { messages.push(message); return { messageId: "mock-accepted" }; } },
    BRIEF_IP_LIMIT: { async limit() { return { success: true }; } },
    BRIEF_LOCATION_LIMIT: { async limit() { return { success: true }; } },
  };
  const worker = createProjectBriefWorker();
  return { env, messages, handle: (input) => worker.fetch(input, env) };
}

test("each contact method requires its own contact information without forcing a booking or unrelated email", () => {
  assert.deepEqual(consultationChannels.map(({ value }) => value), ["phone", "zoom", "email", "text"]);
  for (const preferredChannel of ["phone", "text"]) {
    const normalized = normalizeConsultationRequest(consultation({ preferredChannel, email: undefined, phone: " +44 20 7946 0958 " }));
    assert.equal(normalized.phone, "+44 20 7946 0958");
    assert.equal(Object.hasOwn(normalized, "email"), false);
  }
  for (const preferredChannel of ["zoom", "email"]) {
    const normalized = normalizeConsultationRequest(consultation({ preferredChannel, name: " Alex Example ", email: " alex@example.test " }));
    assert.equal(normalized.name, "Alex Example");
    assert.equal(normalized.email, "alex@example.test");
    assert.equal(Object.hasOwn(normalized, "phone"), false);
  }
  for (const [overrides, field] of [
    [{ preferredChannel: "phone", email: undefined }, "phone"],
    [{ preferredChannel: "text", email: undefined }, "phone"],
    [{ preferredChannel: "zoom", email: undefined }, "email"],
    [{ preferredChannel: "email", email: undefined }, "email"],
    [{ preferredChannel: "text", phone: "+1 212 555 0199", email: "not-an-email" }, "email"],
    [{ preferredChannel: "phone", phone: "555", email: undefined }, "phone"],
    [{ preferredChannel: "phone", phone: "+1 212 555 0199\nBcc: other@example.test" }, "phone"],
  ]) assert.throws(() => normalizeConsultationRequest(consultation(overrides)), (error) => error.field === field);
});

test("asynchronous channels never carry scheduling fields and draft text contains only supplied details", () => {
  for (const preferredChannel of ["email", "text"]) {
    const input = consultation({ preferredChannel, ...(preferredChannel === "text" ? { email: undefined, phone: "+1 212 555 0199" } : {}), availability: "Tuesday after 2 pm", message: "A small website\r\nwith a contact page." });
    const normalized = normalizeConsultationRequest(input);
    assert.equal(Object.hasOwn(normalized, "availability"), false);
    assert.equal(normalized.message, "A small website\nwith a contact page.");
    const text = formatConsultationRequestText(normalized);
    assert.doesNotMatch(text, /Tuesday|Availability|undefined|null/);
    assert.match(text, /No appointment or meeting has been confirmed/);
  }
  for (const preferredChannel of ["phone", "zoom"]) {
    const normalized = normalizeConsultationRequest(consultation({ preferredChannel, ...(preferredChannel === "phone" ? { email: undefined, phone: "+1 212 555 0199" } : {}), availability: " Tuesday after 2 pm " }));
    assert.equal(normalized.availability, "Tuesday after 2 pm");
    assert.match(formatConsultationRequestText(normalized), /Availability to discuss:\nTuesday after 2 pm/);
  }
  assert.match(formatConsultationRequestText({ name: "Alex", preferredChannel: "email", email: "alex@example.test" }), /Preferred contact: Email/,
    "An email fallback can format contact details without submission metadata");
});

test("the request schema rejects tampering, header injection, excessive text, and invalid submission metadata", () => {
  const now = Date.now();
  const cases = [
    { name: "" }, { name: "x".repeat(161) }, { preferredChannel: "sms_gateway" },
    { email: "alex@example.test\r\nBcc: other@example.test" },
    { email: "alex..example@example.test" }, { phone: "+1234567890123456" },
    { message: "x".repeat(2001) }, { availability: "x".repeat(301) },
    { message: "bad\u0000text" }, { name: "bad\uD800" },
    { consent: false }, { consent: "true" }, { honeypot: "spam" },
    { version: 2 }, { kind: "booking" }, { submissionId: "not-a-uuid" },
    { startedAt: new Date(now).toISOString() }, { startedAt: now + 120_000 },
    { startedAt: now - 8 * 86400_000 }, { startedAt: "not-a-date" },
    { to: "other@example.test" }, { attachments: [] }, { files: [] },
  ];
  for (const overrides of cases) assert.throws(() => normalizeConsultationRequest(consultation(overrides), { now }), TypeError);
  assert.throws(() => normalizeConsultationRequest([]), TypeError);
  assert.throws(() => normalizeConsultationRequest(null), TypeError);
});

test("consultations notify only the fixed owner and include the selected channel without creating appointments or client messages", async () => {
  const { handle, messages } = setup();
  for (const preferredChannel of ["phone", "zoom", "email", "text"]) {
    const input = consultation({
      preferredChannel,
      ...(["phone", "text"].includes(preferredChannel) ? { email: undefined, phone: "+1 212 555 0199" } : {}),
      message: "Please help with <my website> & its form.", availability: "Tuesday afternoon",
    });
    const response = await handle(request(input));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const receipt = await response.json();
    assert.equal(receipt.status, "sent");
    assert.match(receipt.reference, /^4U-[0-9A-F]{12}$/);
    const mail = messages.at(-1);
    assert.equal(mail.to, recipient);
    assert.deepEqual(mail.from, { email: sender, name: "4u Digital" });
    assert.equal(mail.replyTo, input.email);
    assert.equal(Object.hasOwn(mail, "replyTo"), Boolean(input.email));
    assert.equal(Object.hasOwn(mail, "attachments"), false);
    assert.equal(mail.headers["X-4u-Consultation-Reference"], receipt.reference);
    assert.match(mail.subject, /^Consultation request — 4u Digital — 4U-/);
    assert.match(mail.text, /Please help with <my website> & its form/);
    assert.match(mail.html, /&lt;my website&gt; &amp; its form/);
    assert.doesNotMatch(mail.html, /<my website>/);
    assert.match(mail.text, /No appointment or meeting has been confirmed/);
    assert.equal(mail.text.includes("Tuesday afternoon"), ["phone", "zoom"].includes(preferredChannel));
  }
  assert.equal(messages.length, 4, "Each request sends one owner notification and no client acknowledgment");
});

test("consultation validation, origin, IP, body limits and shared rate limits reject requests before sending", async () => {
  const { handle, env, messages } = setup();
  assert.equal((await handle(request(consultation(), { Origin: "https://other.example.test" }))).status, 403);
  assert.equal((await handle(request(consultation(), { "CF-Connecting-IP": "" }))).status, 403);
  assert.equal((await handle(request(consultation(), { "Content-Length": "10485761" }))).status, 413);
  for (const overrides of [
    { preferredChannel: "phone", email: undefined }, { preferredChannel: "zoom", email: undefined },
    { consent: false }, { honeypot: "spam" }, { message: "x".repeat(2001) },
    { email: "bad\r\nBcc:other@example.test" }, { attachments: [{ content: "bytes" }] },
    { to: "other@example.test" },
  ]) assert.equal((await handle(request(consultation(overrides)))).status, 400);
  const malformed = new Request(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, "CF-Connecting-IP": "192.0.2.25" }, body: "{" });
  assert.equal((await handle(malformed)).status, 400);
  env.BRIEF_IP_LIMIT.limit = async () => ({ success: false });
  const limited = await handle(request(consultation()));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  env.BRIEF_IP_LIMIT.limit = async () => ({ success: true });
  env.BRIEF_LOCATION_LIMIT.limit = async () => ({ success: false });
  assert.equal((await handle(request(consultation()))).status, 429);
  assert.equal(messages.length, 0);
});

test("consultation retries reuse the receipt, changed details conflict, and untagged legacy JSON retains its brief behavior", async () => {
  const { handle, messages } = setup();
  const input = consultation();
  const first = await (await handle(request(input))).json();
  assert.deepEqual(await (await handle(request(input))).json(), first);
  assert.equal((await handle(request({ ...input, message: "Different request" }))).status, 409);
  assert.equal(messages.length, 1);
  const legacy = {
    version: 1, requestId: input.submissionId, startedAt: input.startedAt, consent: true, honey: "",
    answers: { projectType: "unsure", contactName: "Legacy Example", contactEmail: "legacy@example.test" },
  };
  const legacyResponse = await handle(request(legacy));
  assert.equal(legacyResponse.status, 200);
  assert.equal(messages.length, 2, "Brief and consultation identities do not consume one another's receipt");
  assert.match(messages[1].subject, /^New project brief — 4u Digital — 4U-/);
  assert.equal(messages[1].replyTo, "legacy@example.test");
  assert.deepEqual(messages[1].attachments, []);
  assert.deepEqual(await (await handle(request(legacy))).json(), await legacyResponse.json());
  assert.equal(messages.length, 2);
});

test("pending and uncertain consultation deliveries never become a false confirmation or immediate duplicate send", async () => {
  const { handle, env } = setup();
  let releaseSend;
  let signalSending;
  let sends = 0;
  const sending = new Promise((resolve) => { signalSending = resolve; });
  env.PROJECT_BRIEF_EMAIL.send = async () => {
    sends++;
    signalSending();
    return new Promise((resolve) => { releaseSend = resolve; });
  };
  const input = consultation({ preferredChannel: "text", email: undefined, phone: "+1 212 555 0199" });
  const first = handle(request(input));
  await sending;
  const pending = await handle(request(input));
  assert.equal(pending.status, 409);
  assert.equal(pending.headers.get("retry-after"), "15");
  releaseSend(undefined);
  const uncertain = await first;
  assert.equal(uncertain.status, 503);
  assert.match((await uncertain.json()).message, /could not confirm email delivery/i);
  assert.equal((await handle(request(input))).status, 503);
  assert.equal(sends, 1);
});

test("a rejected provider rate limit permits retry without falsely claiming delivery", async () => {
  const { handle, env } = setup();
  let attempts = 0;
  env.PROJECT_BRIEF_EMAIL.send = async () => {
    if (++attempts === 1) throw Object.assign(new Error("Rate limited"), { code: "E_RATE_LIMIT_EXCEEDED" });
    return { messageId: "accepted-after-limit" };
  };
  const input = consultation();
  const limited = await handle(request(input));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.equal((await limited.json()).ok, false);
  assert.equal((await handle(request(input))).status, 200);
  assert.equal(attempts, 2);
});
