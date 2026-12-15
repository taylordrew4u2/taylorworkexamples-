export const consultationChannels = Object.freeze([
  { value: "phone", label: "Phone call" },
  { value: "zoom", label: "Zoom" },
  { value: "email", label: "Email" },
  { value: "text", label: "Text" },
].map(Object.freeze));

const allowedFields = new Set([
  "kind", "version", "submissionId", "startedAt", "consent", "honeypot",
  "name", "preferredChannel", "email", "phone", "message", "availability",
]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const emailPattern = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/u;

function invalid(field, message) {
  return Object.assign(new TypeError(message), { field });
}

function text(input, field, label, maximum, multiline = false) {
  const value = input[field];
  if (value === undefined) return "";
  if (typeof value !== "string") throw invalid(field, `${label} must be text.`);
  if (value.length > maximum) throw invalid(field, `${label} must be ${maximum} characters or fewer.`);
  const controls = multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u : /[\u0000-\u001F\u007F-\u009F]/u;
  if (controls.test(value) || /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value)) {
    throw invalid(field, `${label} contains an unsupported character. Please retype it.`);
  }
  return value.replace(/\r\n?/gu, "\n").trim();
}

function normalizeDetails(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw invalid("name", "Please complete your contact details.");
  const name = text(input, "name", "Your name", 160);
  if (!name) throw invalid("name", "Please enter your name.");
  const preferredChannel = input.preferredChannel;
  if (!consultationChannels.some(({ value }) => value === preferredChannel)) {
    throw invalid("preferredChannel", "Choose phone, Zoom, email, or text.");
  }
  const email = text(input, "email", "Your email address", 254);
  if (email) {
    const local = email.split("@")[0];
    if (!emailPattern.test(email) || local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
      throw invalid("email", "Please enter a valid email address.");
    }
  } else if (["zoom", "email"].includes(preferredChannel)) {
    throw invalid("email", "Please enter the email address where I can contact you.");
  }
  const phone = text(input, "phone", "Your phone number", 50);
  if (phone) {
    const digits = phone.replace(/\D/gu, "");
    if (!/^\+?[0-9 ().-]+$/u.test(phone) || digits.length < 7 || digits.length > 15) {
      throw invalid("phone", "Please enter a phone number, including the country or area code.");
    }
  } else if (["phone", "text"].includes(preferredChannel)) {
    throw invalid("phone", "Please enter the phone number where I can contact you.");
  }
  const message = text(input, "message", "Your message", 2000, true);
  const availability = text(input, "availability", "Your availability", 300, true);
  return {
    name, preferredChannel,
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(message ? { message } : {}),
    ...(["phone", "zoom"].includes(preferredChannel) && availability ? { availability } : {}),
  };
}

/** Validate the complete JSON request. This does not book or confirm a meeting. */
export function normalizeConsultationRequest(input, { now = Date.now() } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input) || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) {
    throw invalid("name", "Please complete your contact details.");
  }
  for (const field of Object.keys(input)) {
    if (!allowedFields.has(field)) throw invalid(field, "This request contains an unsupported field. Please reload and try again.");
  }
  if (input.kind !== "consultation" || input.version !== 1 || typeof input.submissionId !== "string" || !uuid.test(input.submissionId)) {
    throw invalid("submissionId", "Please refresh this page before sending your request.");
  }
  if (input.honeypot !== "") throw invalid("honeypot", "We could not accept this request.");
  if (input.consent !== true) throw invalid("consent", "Please agree to send your details to 4u Digital so I can respond.");
  const started = typeof input.startedAt === "number" ? input.startedAt : typeof input.startedAt === "string" ? Date.parse(input.startedAt) : NaN;
  if (!Number.isFinite(started) || started > now + 60_000 || now - started < 3000 || now - started > 7 * 86400_000) {
    throw invalid("startedAt", "Please spend a moment reviewing your details, then try again.");
  }
  return {
    kind: "consultation", version: 1,
    submissionId: input.submissionId.toLowerCase(),
    startedAt: new Date(started).toISOString(),
    consent: true, honeypot: "",
    ...normalizeDetails(input),
  };
}

/** Format contact details for a notification or email draft; never create a booking. */
export function formatConsultationRequestText(input) {
  const details = normalizeDetails(input);
  const label = consultationChannels.find(({ value }) => value === details.preferredChannel).label;
  return [
    "4u Digital consultation request",
    `Name: ${details.name}`,
    `Preferred contact: ${label}`,
    ...(details.email ? [`Email: ${details.email}`] : []),
    ...(details.phone ? [`Phone: ${details.phone}`] : []),
    ...(details.message ? [`What I would like help with:\n${details.message}`] : []),
    ...(details.availability ? [`Availability to discuss:\n${details.availability}`] : []),
    "This is a request to start a conversation. No appointment or meeting has been confirmed.",
  ].join("\n\n");
}
