import { consultationChannels } from "./consultation-request-schema.js";
import { escape } from "./render-projects.js";

export function renderConsultationRequest() {
  return `<section id="request" class="consultation-request-section" aria-label="Request a consultation">
    <aside class="consultation-direct-contact" aria-label="Email 4u Digital">
      <p class="consultation-direct-title">Email 4u Digital</p>
      <a id="consultation-email-fallback" class="consultation-email-address" href="mailto:admin@customtechbuilt4u.com?subject=Consultation%20request">admin@customtechbuilt4u.com</a>
      <div class="consultation-direct-actions">
        <a id="consultation-gmail-fallback" class="consultation-direct-button" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=admin%40customtechbuilt4u.com&amp;su=Consultation%20request" target="_blank" rel="noopener noreferrer">Open in Gmail<span class="sr-only"> (opens an unsent draft in a new tab)</span></a>
        <button id="consultation-copy-email" class="consultation-direct-button" type="button" hidden>Copy email</button>
      </div>
      <p class="consultation-hint">Email links open a draft for you to review and send.</p>
      <p id="consultation-copy-status" class="consultation-copy-status" role="status" aria-live="polite"></p>
    </aside>
    <form id="consultation-request" class="consultation-request" hidden>
      <fieldset class="consultation-channel-fieldset">
        <legend>How would you like to connect?</legend>
        <div class="consultation-channels">${consultationChannels.map(({ value, label }) => `<label class="consultation-channel"><input type="radio" name="preferredChannel" value="${escape(value)}" required /><span>${escape(label)}</span></label>`).join("")}</div>
      </fieldset>
      <div class="consultation-field"><label for="consultation-name">Your name</label><input id="consultation-name" name="name" autocomplete="name" maxlength="160" required /></div>
      <div id="consultation-email-field" class="consultation-field" hidden><label for="consultation-email">Email address</label><input id="consultation-email" name="email" type="email" autocomplete="email" maxlength="254" disabled /><p id="consultation-email-help" class="consultation-hint"></p></div>
      <div id="consultation-phone-field" class="consultation-field" hidden><label id="consultation-phone-label" for="consultation-phone">Phone number</label><input id="consultation-phone" name="phone" type="tel" autocomplete="tel" maxlength="40" disabled /><p class="consultation-hint">Include your country code if you’re outside the US.</p></div>
      <div id="consultation-availability-field" class="consultation-field" hidden><label for="consultation-availability">When works for you? <span>(optional)</span></label><input id="consultation-availability" name="availability" maxlength="300" placeholder="For example, weekday afternoons, Eastern time" disabled /><p class="consultation-hint">I’ll get in touch to agree a time. This request does not confirm an appointment.</p></div>
      <div class="consultation-field"><label for="consultation-message">What would you like help with? <span>(optional)</span></label><textarea id="consultation-message" name="message" rows="3" maxlength="2000" placeholder="A sentence is plenty."></textarea></div>
      <div class="consultation-trap" aria-hidden="true"><label for="consultation-company-website">Leave this blank</label><input id="consultation-company-website" name="honeypot" tabindex="-1" autocomplete="off" /></div>
      <p class="consultation-permission">By sending, you ask 4u Digital to contact you about this request using your chosen method. <a href="../privacy/">Privacy policy</a>.</p>
      <button id="consultation-send" class="button button-dark" type="submit">Send request <span aria-hidden="true">→</span></button>
      <p id="consultation-status" class="consultation-status" role="status" aria-live="polite"></p>
    </form>
    <noscript><p>Choose phone, Zoom, email, or text in an email to <a class="text-link" href="mailto:admin@customtechbuilt4u.com?subject=Consultation%20request">admin@customtechbuilt4u.com</a>. Include your name and the email address or phone number you’d like me to use. No account or appointment time is needed to ask.</p></noscript>
    <section id="consultation-result" class="consultation-result" tabindex="-1" aria-labelledby="consultation-result-title" hidden><h2 id="consultation-result-title">Your request is on its way.</h2><p id="consultation-result-message"></p><p id="consultation-reference" class="consultation-hint"></p><a class="text-link" href="../work/">View projects <span aria-hidden="true">→</span></a></section>
  </section><!-- consultation-request:end -->`;
}
