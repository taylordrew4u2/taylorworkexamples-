import { clientCare } from "./client-care.js";

// Shared unchanged offer promises for the offer and public guarantee policy.
export const launchOfferPaymentTerms = "Half is paid at the start and half at launch. If the first design review, before any code is written, is not right, the deposit comes back.";
export const launchOfferContentChangeTerms = "This website offer also includes three months of content changes after launch, so hours, prices, and photos can settle in. That offer-specific benefit is in addition to the 30-day money-back guarantee and reasonable changes included with every project.";

const websitePrice = 300;
const workflowPrice = 600;

export const launchOffer = {
  title: "Website packages for businesses and individuals",
  metaTitle: `Website Packages from $${websitePrice} | 4u Digital`,
  description: `A custom website for $${websitePrice}, or $${workflowPrice} with one booking or ordering workflow. Agree the scope and price before building. Your custom code is yours.`,
  eyebrow: "WEBSITE PACKAGES",
  heading: `A website you own, for $${websitePrice}.`,
  intro: `Get up to five pages for $${websitePrice}, or add one booking or ordering workflow for $${workflowPrice} total.`,
  modified: "2026-12-15",
  price: String(websitePrice),
  workflowPrice: String(workflowPrice),
  scopeDescription: "Up to five pages for a business or personal website. Scope, total price, and timeline agreed in writing before building.",
  sections: [
    {
      heading: `What the $${websitePrice} site includes.`,
      text: `Up to five pages, built in code and laid out for phones first: what you do, your services or menu, hours, address, examples of your work, and a contact or request form that lands in your inbox. The domain and hosting are set up in your name. ${launchOfferContentChangeTerms}`,
    },
    {
      heading: `What the $${workflowPrice} package adds.`,
      text: "Booking or ordering built into the same site. For a salon or studio, that is choosing a service and requesting a time, with a staff view to accept it. For a restaurant, that is a pickup menu with options and a staff order queue. For a school or program, that is enrollment, tour booking, or a waitlist. A first version covers one complete task; delivery, loyalty, or a native app can come later.",
    },
    {
      heading: "How it works.",
      text: `Start with a consultation by phone, Zoom, email, or text to discuss the fit. If seeing your space or workflow would help, we can arrange a visit in Manhattan, Brooklyn, or parts of Queens. A consultation does not commit you to a paid project. Before the build, we agree the scope, price, project start, and target launch date in writing, including the pages, form or booking flow, and who supplies the content and access. ${launchOfferPaymentTerms}`,
    },
    {
      heading: "What you own.",
      text: "The code, the domain, the hosting account, and your data. There is no monthly builder fee and no percentage on bookings or orders. After the first year, the domain renews in your name for about $20 a year, and hosting runs $0 to $10 a month depending on traffic.",
    },
  ],
  faq: [
    {
      question: "Who are these website packages for?",
      answer: "Businesses and individuals who need a new website or a rebuild. We agree the included pages or workflow, total price, project start, and target launch date in writing before building. A consultation does not reserve development capacity or commit you to paid work.",
    },
    {
      question: "When could my project start and launch?",
      answer: "We agree the project start and target launch date in writing before building. Timing depends on the scope, capacity, and when content and account access are available. The consultation helps identify those requirements; booking it does not promise a project start or launch date.",
    },
    {
      question: "What if I need more than the package includes?",
      answer: "Extra pages, additional workflows, and integrations are quoted for the work you need. You approve the scope and total price before building.",
    },
    {
      question: "I already have a website. Does the offer apply?",
      answer: "Yes. A rebuild of an existing site counts. Bring the current address and what frustrates you about it. Useful content carries over.",
    },
    {
      question: "Can the site connect to the booking tool I already use?",
      answer: "Often. The site can link to it, or a custom booking flow can replace it. Share the tool you use and its access can be checked before anything is promised.",
    },
    {
      question: "Do I need content ready?",
      answer: "No. Bring what you have, even a service list and a few photos. Missing content is identified at the start and who supplies it is agreed before building.",
    },
    ...clientCare.faq,
  ],
  bookingIntro: "Choose phone, Zoom, email, or text for your consultation. A rough idea is enough to start, and the consultation does not commit you to a paid project. For project questions, email admin@customtechbuilt4u.com.",
  serviceSlugs: [
    "website-development",
    "salon-booking-app-development",
    "restaurant-ordering-app-development",
  ],
};
