import { briefEndpoint, canSendBriefOnline } from "./project-brief-config.js";

const form = document.querySelector("#consultation-request");
if (form && form.dataset.consultationReady !== "true") {
  const startedAt = new Date().toISOString();
  const byId = (id) => document.getElementById(id);
  const name = byId("consultation-name");
  const email = byId("consultation-email");
  const phone = byId("consultation-phone");
  const availability = byId("consultation-availability");
  const message = byId("consultation-message");
  const send = byId("consultation-send");
  const status = byId("consultation-status");
  const fallback = byId("consultation-email-fallback");
  const gmailFallback = byId("consultation-gmail-fallback");
  const copyEmail = byId("consultation-copy-email");
  const copyStatus = byId("consultation-copy-status");
  const businessEmail = "admin@customtechbuilt4u.com";
  const encodeMailtoValue = (value) => encodeURIComponent(value.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/gu, "\uFFFD"));
  const online = canSendBriefOnline(window.location.hostname);
  let pending = false;
  let lastAnswers = "";
  let submissionId = "";
  const channel = () => form.querySelector('[name="preferredChannel"]:checked')?.value || "";
  const values = () => {
    const preferredChannel = channel();
    return {
      name: name.value.trim(), preferredChannel,
      email: ["email", "zoom"].includes(preferredChannel) ? email.value.trim() : "",
      phone: ["phone", "text"].includes(preferredChannel) ? phone.value.trim() : "",
      availability: ["phone", "zoom"].includes(preferredChannel) ? availability.value.trim() : "",
      message: message.value.trim(),
    };
  };
  function updateFallback() {
    const answers = values();
    const labels = { phone: "Phone call", zoom: "Zoom", email: "Email", text: "Text" };
    const lines = ["Hi 4u Digital,", "", "I’d like a free consultation.",
      `Name: ${answers.name}`, `Preferred contact: ${labels[answers.preferredChannel] || "Phone, Zoom, email, or text (please choose)"}`,
      answers.email && `Email: ${answers.email}`, answers.phone && `Phone: ${answers.phone}`,
      answers.availability && `Availability: ${answers.availability}`,
      answers.message && `What I need: ${answers.message}`,
    ].filter((line) => line !== false && line !== "").join("\n");
    // mailto needs URI-encoded spaces and CRLF, rather than HTML form encoding.
    const mailtoBody = lines.replace(/\r\n|\r|\n/g, "\r\n");
    fallback.href = `mailto:${businessEmail}?subject=${encodeMailtoValue("Consultation request")}&body=${encodeMailtoValue(mailtoBody)}`;
    const gmailDraft = new URL("https://mail.google.com/mail/");
    gmailDraft.searchParams.set("view", "cm");
    gmailDraft.searchParams.set("fs", "1");
    gmailDraft.searchParams.set("to", businessEmail);
    gmailDraft.searchParams.set("su", "Consultation request");
    gmailDraft.searchParams.set("body", lines);
    gmailFallback.href = gmailDraft.href;
  }
  function updateFields() {
    const selected = channel();
    const needsEmail = ["zoom", "email"].includes(selected);
    const needsPhone = ["phone", "text"].includes(selected);
    const needsTime = ["phone", "zoom"].includes(selected);
    byId("consultation-email-field").hidden = !needsEmail;
    email.disabled = !needsEmail || pending;
    email.required = needsEmail;
    byId("consultation-email-help").textContent = selected === "zoom" ? "I’ll email you to arrange a time and send the Zoom link." : "I’ll reply to this address. No appointment needed.";
    byId("consultation-phone-field").hidden = !needsPhone;
    phone.disabled = !needsPhone || pending;
    phone.required = needsPhone;
    byId("consultation-phone-label").textContent = selected === "text" ? "Mobile number" : "Phone number";
    byId("consultation-availability-field").hidden = !needsTime;
    availability.disabled = !needsTime || pending;
    updateFallback();
  }
  function setStatus(text, state = "") {
    status.textContent = text;
    status.dataset.state = state;
  }
  function setPending(value) {
    pending = value;
    form.setAttribute("aria-busy", String(value));
    for (const input of form.querySelectorAll("input, textarea, button")) input.disabled = value;
    updateFields();
    send.textContent = value ? "Sending…" : online ? "Send request →" : "Open email draft →";
  }
  updateFields();
  copyEmail.addEventListener("click", async () => {
    copyStatus.textContent = "";
    if (typeof navigator.clipboard?.writeText !== "function") {
      copyStatus.textContent = "Copy isn’t available here. Select the email address above and copy it manually.";
      return;
    }
    copyEmail.disabled = true;
    try {
      await navigator.clipboard.writeText(businessEmail);
      copyStatus.textContent = "Email address copied.";
    } catch {
      copyStatus.textContent = "The email address could not be copied. Select it above and copy it manually.";
    } finally {
      copyEmail.disabled = false;
    }
  });
  if (!online) {
    send.textContent = "Open email draft →";
    setStatus("This preview opens an email draft. You choose whether to send it. You can also use the form on customtechbuilt4u.com.");
  }
  form.addEventListener("change", updateFields);
  form.addEventListener("input", updateFallback);
  phone.addEventListener("input", () => phone.setCustomValidity(""));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending) return;
    const answers = values();
    if (["phone", "text"].includes(answers.preferredChannel)) {
      const digits = answers.phone.replace(/\D/g, "");
      phone.setCustomValidity(/^\+?[0-9 ().-]+$/.test(answers.phone) && digits.length >= 7 && digits.length <= 15 ? "" : "Enter a phone number with 7 to 15 digits, including the country code if needed.");
    }
    if (!form.reportValidity()) return;
    updateFallback();
    if (!online) {
      fallback.click();
      setStatus("Your email draft is ready. Send it in your email app to complete the request.");
      return;
    }
    const fingerprint = JSON.stringify(answers);
    if (fingerprint !== lastAnswers || !submissionId) {
      lastAnswers = fingerprint;
      submissionId = crypto.randomUUID();
    }
    setPending(true);
    setStatus("Sending your request…");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(briefEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", signal: controller.signal,
        body: JSON.stringify({ kind: "consultation", version: 1, submissionId, startedAt, consent: true,
          honeypot: byId("consultation-company-website").value, ...answers }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status !== 200 || result.ok !== true || result.status !== "sent" || typeof result.reference !== "string" || !result.reference) {
        const retryMessage = response.status === 429 ? "Please wait a minute before trying again, or email me directly." : result.status === "uncertain" || response.status === 503 ? "Delivery could not be confirmed. Your details are still here. You can try again or use the email link." : "Your request could not be sent. Check your details and try again, or use the email link.";
        const validation = response.status === 400 && typeof result.message === "string" && result.message.length <= 300;
        throw Object.assign(new Error(validation ? result.message : retryMessage), { field: validation ? result.field : undefined });
      }
      const directions = {
        phone: "I’ll contact you at the phone number you gave to arrange a call.",
        zoom: "I’ll email you to arrange a time and send a Zoom link.",
        email: "I’ll reply to the email address you gave. No appointment is needed.",
        text: "I’ll text the mobile number you gave. No appointment is needed.",
      };
      byId("consultation-result-message").textContent = `The email service accepted your request for delivery to 4u Digital. ${directions[answers.preferredChannel]}${["phone", "zoom"].includes(answers.preferredChannel) ? " Your appointment is not confirmed yet." : ""}`;
      byId("consultation-reference").textContent = `Request reference: ${result.reference}`;
      form.hidden = true;
      byId("consultation-result").hidden = false;
      byId("consultation-result").focus();
    } catch (error) {
      setStatus(error.name === "AbortError" ? "Delivery could not be confirmed. Your details are still here. You can try again or email me directly." : error.message || "Your request could not be sent. Please try again or email me directly.", "error");
      setPending(false);
      ({ name, email, phone, message, availability }[error.field])?.focus();
    } finally {
      clearTimeout(timeout);
      setPending(false);
    }
  });
  form.hidden = false;
  copyEmail.hidden = false;
  form.dataset.consultationReady = "true";
}
