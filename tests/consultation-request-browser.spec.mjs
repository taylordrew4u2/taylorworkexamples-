import { test, expect } from "@playwright/test";

const endpoint = "**/api/project-brief";
const contact = { name: "Sample Client", email: "sample@example.test", phone: "+1 212 555 0100" };
const receipt = { ok: true, status: "sent", reference: "CONSULT-TEST-0001" };

function mailtoFields(draft) {
  return Object.fromEntries(draft.search.slice(1).split("&").map((field) => {
    const separator = field.indexOf("=");
    return [decodeURIComponent(field.slice(0, separator)), decodeURIComponent(field.slice(separator + 1))];
  }));
}

async function chooseChannel(page, channel) {
  await page.locator(`[name="preferredChannel"][value="${channel}"]`).check();
}

async function enterMinimum(page, channel) {
  await chooseChannel(page, channel);
  await page.locator("#consultation-name").fill(contact.name);
  await page.locator(["email", "zoom"].includes(channel) ? "#consultation-email" : "#consultation-phone")
    .fill(["email", "zoom"].includes(channel) ? contact.email : contact.phone);
}

async function expectStaticContactOptions(page) {
  const email = page.locator("#consultation-email-fallback");
  await expect(email).toBeVisible();
  await expect(email).toHaveText("admin@customtechbuilt4u.com");
  await expect(email).toHaveAttribute("href", /^mailto:admin@customtechbuilt4u\.com\?/);
  const gmail = page.getByRole("link", { name: /^Open in Gmail/ });
  await expect(gmail).toBeVisible();
  await expect(gmail).toHaveAttribute("target", "_blank");
  await expect(gmail).toHaveAttribute("rel", "noopener noreferrer");
  const draft = new URL(await gmail.getAttribute("href"));
  expect(draft.origin).toBe("https://mail.google.com");
  expect(draft.pathname).toBe("/mail/");
  expect(Object.fromEntries(draft.searchParams)).toEqual({
    view: "cm", fs: "1", to: "admin@customtechbuilt4u.com", su: "Consultation request",
  });
  await expect(page.locator("#consultation-copy-email")).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  // A missing test stub must never send a real inquiry.
  await page.route(endpoint, (route) => route.abort());
  await page.goto("/contact/#request");
});

test("the short form asks only for the chosen contact method and optional context", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact 4u Digital.");
  const form = page.locator("#consultation-request");
  await expect(form).toBeVisible();
  await expect(form.getByRole("radio")).toHaveCount(4);
  await expect(form.locator('input[type="date"], input[type="time"], input[type="datetime-local"], input[type="password"]')).toHaveCount(0);
  await expect(page.locator("#consultation-result")).toBeHidden();
  await expect(page.locator("#consultation-email")).toBeHidden();
  await expect(page.locator("#consultation-phone")).toBeHidden();
  await expect(page.locator("#consultation-message")).not.toHaveAttribute("required");

  for (const channel of ["phone", "zoom", "email", "text"]) {
    await chooseChannel(page, channel);
    const usesEmail = ["zoom", "email"].includes(channel);
    const active = page.locator(usesEmail ? "#consultation-email" : "#consultation-phone");
    const inactive = page.locator(usesEmail ? "#consultation-phone" : "#consultation-email");
    await expect(active).toBeVisible();
    await expect(active).toBeEnabled();
    await expect(active).toHaveAttribute("required", "");
    await expect(inactive).toBeHidden();
    await expect(inactive).toBeDisabled();
    await expect(inactive).not.toHaveAttribute("required");
    const availability = page.locator("#consultation-availability");
    await expect(availability).not.toHaveAttribute("required");
    if (["phone", "zoom"].includes(channel)) {
      await expect(availability).toBeVisible();
      await expect(availability).toBeEnabled();
    } else {
      await expect(availability).toBeHidden();
      await expect(availability).toBeDisabled();
    }
  }

  await page.locator("#consultation-phone").fill(contact.phone);
  await chooseChannel(page, "email");
  await page.locator("#consultation-email").fill(contact.email);
  await chooseChannel(page, "phone");
  await expect(page.locator("#consultation-phone")).toHaveValue(contact.phone);
  await chooseChannel(page, "zoom");
  await expect(page.locator("#consultation-email")).toHaveValue(contact.email);
});

for (const channel of ["phone", "zoom", "email", "text"]) {
  test(`${channel} works with just a name and the matching contact detail`, async ({ page }) => {
    const requests = [];
    await page.route(endpoint, async (route) => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ status: 200, json: receipt });
    });
    await enterMinimum(page, channel);
    await page.getByRole("button", { name: /^Send request/ }).click();
    await expect(page.locator("#consultation-result")).toBeVisible();
    await expect(page.locator("#consultation-result")).toBeFocused();
    await expect(page.locator("#consultation-request")).toBeHidden();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      kind: "consultation", version: 1, name: contact.name, preferredChannel: channel,
      email: ["email", "zoom"].includes(channel) ? contact.email : "",
      phone: ["phone", "text"].includes(channel) ? contact.phone : "",
      message: "", availability: "", consent: true, honeypot: "",
    });
    expect(requests[0].submissionId).toMatch(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i);
    await expect(page.locator("#consultation-reference")).toContainText(receipt.reference);
    await expect(page.locator("#consultation-result-message")).toContainText(/accepted.*for delivery/i);
    if (["phone", "zoom"].includes(channel)) {
      await expect(page.locator("#consultation-result-message")).toContainText(/appointment is not confirmed/i);
    } else {
      await expect(page.locator("#consultation-result-message")).toContainText(/No appointment is needed/i);
    }
  });
}

test("changing preference preserves typed details but sends only the selected contact route", async ({ page }) => {
  let payload;
  await page.route(endpoint, async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: receipt });
  });
  await enterMinimum(page, "phone");
  await page.locator("#consultation-availability").fill("Weekday afternoons, Eastern time");
  await page.locator("#consultation-message").fill("  I need a simple business website.  ");
  await chooseChannel(page, "email");
  await page.locator("#consultation-email").fill(contact.email);
  const fallback = new URL(await page.locator("#consultation-email-fallback").getAttribute("href"));
  expect(fallback.protocol).toBe("mailto:");
  expect(fallback.pathname).toBe("admin@customtechbuilt4u.com");
  expect(mailtoFields(fallback).body).toContain("Preferred contact: Email");
  expect(mailtoFields(fallback).body).not.toContain(contact.phone);
  await page.getByRole("button", { name: /^Send request/ }).click();
  await expect(page.locator("#consultation-result")).toBeVisible();
  expect(payload).toMatchObject({ preferredChannel: "email", email: contact.email,
    phone: "", availability: "", message: "I need a simple business website." });
});

test("email and Gmail drafts retain selected details without inactive contact fields", async ({ page }) => {
  await enterMinimum(page, "phone");
  const name = "Sample Client — José 客户 𐐀";
  const email = "sample+shop@example.test";
  const availability = "Weekday afternoons, Eastern time";
  const message = "C++ & café + shop\nKeep 你好 𐐀 on the existing domain.";
  await page.locator("#consultation-name").fill(name);
  await page.locator("#consultation-availability").fill(availability);
  await page.locator("#consultation-message").fill(message);
  await chooseChannel(page, "email");
  await page.locator("#consultation-email").fill(email);

  for (const channel of ["email", "text"]) {
    await chooseChannel(page, channel);
    const mailto = new URL(await page.locator("#consultation-email-fallback").getAttribute("href"));
    const fields = mailtoFields(mailto);
    const gmail = new URL(await page.locator("#consultation-gmail-fallback").getAttribute("href"));
    expect(mailto.search).toContain("subject=Consultation%20request");
    expect(mailto.search).toContain("%2B");
    expect(mailto.search).toContain("%26");
    expect(mailto.search).not.toContain("+");
    expect(mailto.search).toContain("%0D%0A");
    expect(mailto.search.replace(/%0D%0A/gi, "")).not.toMatch(/%0[AD]/i);
    expect(fields.subject).toBe("Consultation request");
    expect(fields.body).toContain(`What I need: ${message.replace(/\n/g, "\r\n")}`);
    expect(gmail.origin).toBe("https://mail.google.com");
    expect(gmail.searchParams.get("view")).toBe("cm");
    expect(gmail.searchParams.get("to")).toBe(mailto.pathname);
    expect(gmail.searchParams.get("su")).toBe(fields.subject);
    expect(gmail.searchParams.get("body")).toBe(fields.body.replace(/\r\n/g, "\n"));
    const body = gmail.searchParams.get("body");
    expect(body).toContain(`Name: ${name}`);
    expect(body).toContain(`Preferred contact: ${channel === "email" ? "Email" : "Text"}`);
    expect(body).toContain(`What I need: ${message}`);
    expect(body).toContain(channel === "email" ? email : contact.phone);
    expect(body).not.toContain(channel === "email" ? contact.phone : email);
    expect(body).not.toContain(availability);
  }
  await expect(page.locator("#consultation-result")).toBeHidden();
});

test("malformed pasted Unicode cannot break either email draft", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await enterMinimum(page, "email");
  await page.locator("#consultation-message").evaluate((input) => {
    input.value = `Start ${String.fromCharCode(0xD800)} middle ${String.fromCharCode(0xDC00)} end\nCafé 𐐀`;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const mailto = new URL(await page.locator("#consultation-email-fallback").getAttribute("href"));
  const gmail = new URL(await page.locator("#consultation-gmail-fallback").getAttribute("href"));
  expect(mailtoFields(mailto).body).toContain("Start \uFFFD middle \uFFFD end\r\nCafé 𐐀");
  expect(gmail.searchParams.get("body")).toContain("Start \uFFFD middle \uFFFD end\nCafé 𐐀");
  expect(errors).toEqual([]);
  await expect(page.locator("#consultation-request")).toBeVisible();
  await expect(page.locator("#consultation-result")).toBeHidden();
});

for (const mode of ["denied", "unavailable"]) {
  test(`when the clipboard is ${mode}, manual email copying stays available without a false success`, async ({ page }) => {
    await page.addInitScript((clipboardMode) => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: clipboardMode === "denied" ? {
          writeText: async () => { throw new Error("Clipboard denied for contact test"); },
        } : undefined,
      });
    }, mode);
    await page.reload();
    const copy = page.getByRole("button", { name: "Copy email", exact: true });
    await expect(copy).toBeVisible();
    await copy.click();
    await expect(copy).toBeEnabled();
    const status = page.locator("#consultation-copy-status");
    await expect(status).toHaveAttribute("aria-live", "polite");
    await expect(status).toContainText(/copy.*manually/i);
    await expect(status).not.toContainText("Email address copied.");
    await expect(page.locator("#consultation-email-fallback")).toBeVisible();
    await expect(page.locator("#consultation-result")).toBeHidden();
  });
}

test("a blocked contact module keeps the inline form and email options working", async ({ page }) => {
  await page.route("**/consultation-request.js*", (route) => route.abort());
  await page.reload();
  await expect(page.locator("#consultation-request")).toBeVisible();
  await expect(page.locator("#consultation-copy-email")).toBeVisible();
  await enterMinimum(page, "text");
  const fields = mailtoFields(new URL(await page.locator("#consultation-email-fallback").getAttribute("href")));
  expect(fields.body).toContain(contact.phone);
  await expect(page.locator("#consultation-gmail-fallback")).toBeVisible();
  await expect(page.locator("#consultation-result")).toBeHidden();
});

test("blocking inline and external scripts retains static email and Gmail fallbacks", async ({ page }) => {
  await page.route("**/contact/", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": "script-src 'none'" } });
  });
  await page.reload();
  await expectStaticContactOptions(page);
  await expect(page.locator("#consultation-request")).toBeHidden();
  await expect(page.locator("#consultation-result")).toBeHidden();
});

test("pending requests prevent duplicates, and an uncertain result retains details for a safe retry", async ({ page }) => {
  const requests = [];
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  await page.route(endpoint, async (route) => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) {
      await waiting;
      await route.fulfill({ status: 503, json: { ok: false, status: "uncertain" } });
    } else {
      await route.fulfill({ status: 200, json: receipt });
    }
  });
  await enterMinimum(page, "zoom");
  await page.locator("#consultation-message").fill("A small portfolio website");
  await page.locator("#consultation-availability").fill("Friday morning, Eastern time");
  const send = page.getByRole("button", { name: /^Send request/ });
  await send.click();
  await expect.poll(() => requests.length).toBe(1);
  await expect(page.locator("#consultation-send")).toBeDisabled();
  await expect(page.locator("#consultation-request")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator("#consultation-name")).toBeDisabled();
  await expect(page.locator("#consultation-email")).toBeDisabled();
  await expect(page.locator("#consultation-result")).toBeHidden();
  await page.locator("#consultation-request").evaluate((form) => form.requestSubmit());
  expect(requests).toHaveLength(1);
  release();
  await expect(page.locator("#consultation-status")).toHaveAttribute("data-state", "error");
  await expect(page.locator("#consultation-status")).toContainText(/could not be confirmed/i);
  await expect(page.locator("#consultation-request")).toBeVisible();
  await expect(page.locator("#consultation-result")).toBeHidden();
  await expect(page.locator("#consultation-name")).toHaveValue(contact.name);
  await expect(page.locator("#consultation-email")).toHaveValue(contact.email);
  await expect(page.locator("#consultation-message")).toHaveValue("A small portfolio website");
  await expect(page.locator("#consultation-availability")).toHaveValue("Friday morning, Eastern time");
  await expect(page.locator('[name="preferredChannel"][value="zoom"]')).toBeChecked();
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.locator("#consultation-result")).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1].submissionId, "A retry of unchanged answers keeps the deduplication key").toBe(requests[0].submissionId);
});

for (const [label, response] of [
  ["missing receipt reference", { status: 200, json: { ok: true, status: "sent" } }],
  ["unconfirmed receipt", { status: 200, json: { ok: true, status: "uncertain", reference: receipt.reference } }],
  ["queued instead of sent", { status: 202, json: receipt }],
  ["rate limit", { status: 429, json: { ok: false } }],
]) {
  test(`${label} never produces a success confirmation`, async ({ page }) => {
    await page.route(endpoint, (route) => route.fulfill(response));
    await enterMinimum(page, "text");
    await page.getByRole("button", { name: /^Send request/ }).click();
    await expect(page.locator("#consultation-status")).toHaveAttribute("data-state", "error");
    await expect(page.locator("#consultation-status")).not.toHaveText("");
    await expect(page.locator("#consultation-result")).toBeHidden();
    await expect(page.locator("#consultation-request")).toBeVisible();
    await expect(page.locator("#consultation-phone")).toHaveValue(contact.phone);
    await expect(page.getByRole("button", { name: /^Send request/ })).toBeEnabled();
  });
}

test("invalid required contact details stay on the form without a network request", async ({ page }) => {
  let submissions = 0;
  await page.route(endpoint, (route) => { submissions += 1; return route.abort(); });
  await enterMinimum(page, "phone");
  await page.locator("#consultation-phone").fill("123");
  await page.getByRole("button", { name: /^Send request/ }).click();
  expect(await page.locator("#consultation-phone").evaluate((input) => input.validity.valid)).toBe(false);
  await chooseChannel(page, "email");
  await page.locator("#consultation-email").fill("not-an-email");
  await page.getByRole("button", { name: /^Send request/ }).click();
  expect(await page.locator("#consultation-email").evaluate((input) => input.validity.valid)).toBe(false);
  expect(submissions).toBe(0);
  await expect(page.locator("#consultation-result")).toBeHidden();
});

test.describe("consultation without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("clients can request any contact method through an ordinary email link", async ({ page }) => {
    await expect(page.locator("#consultation-request")).toBeHidden();
    await expect(page.locator("#request noscript p")).toBeVisible();
    await expect(page.locator("#request noscript p")).toContainText(/phone.*Zoom.*email.*text/i);
    await expect(page.locator("#request noscript a")).toHaveAttribute("href", /^mailto:admin@customtechbuilt4u\.com\?/);
    await expectStaticContactOptions(page);
    await expect(page.locator("#consultation-result")).toBeHidden();
  });
});
