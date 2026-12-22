import { clientCare } from "../client-care.js";
import { launchOffer, launchOfferPaymentTerms, launchOfferContentChangeTerms } from "../seo-offer.js";

export const pricing = {
  path: "/pricing/",
  title: "Website, App & Custom Software Pricing | 4u Digital",
  description: "Compare website, app and software project scopes. Find out how 4u Digital prepares a written quote before work starts.",
  heading: "How we quote your project.",
  intro: "Compare what each project includes. Bring your goals to a consultation so we can plan the work together.",
  modified: "2026-12-22",
  entries: [
    {
      id: "business-website", title: "Custom business website", kind: "nyc-offer",
      summary: "Up to five pages, designed and built for phones first.",
      includes: ["Your services, menu, hours, location, and work", "A contact or request form", "Three months of content changes after launch"],
    },
    {
      id: "website-workflow", title: "Website + booking or ordering", kind: "nyc-offer",
      summary: "The website, plus one complete customer workflow and a staff view.",
      includes: ["Appointment requests or a pickup-order flow", "Staff controls to review and manage requests", "The same website-offer benefits"],
    },
    {
      id: "web-app", title: "Focused web app", kind: "project",
      summary: "One core user workflow, with accounts and shared data where agreed.",
      includes: ["The screens and access roles for that workflow", "A useful first version for phones and computers", "Additional workflows and integrations scoped separately"],
    },
    {
      id: "apple-app", title: "iPhone / iPad or Mac app", kind: "project",
      summary: "One Apple platform and a focused first-release workflow.",
      includes: ["Native screens, testing, and release preparation", "Other platforms, backend, payments, or sync scoped separately", "Submission preparation; store approval is an external review"],
    },
    {
      id: "business-software", title: "Focused business software", kind: "project",
      summary: "One defined staff workflow, specialist tool, or integration.",
      includes: ["A complete task with a result your team can check", "Data, access, and deployment needs agreed together", "Complex legacy systems, migration, or more workflows quoted separately"],
    },
    {
      id: "additional-work", title: "Additional work", kind: "hourly",
      summary: "Separately agreed improvements, updates, or additional project work.",
      includes: ["The work and hourly arrangement agreed in writing", "Included guarantee changes remain included", "Existing contracted support commitments still apply"],
    },
  ],
  budgetNote: "Your written quote confirms the included work, total price, and timeline.",
  runningCosts: "There is no required maintenance subscription. Any third-party costs—such as domain renewals, hosting, app-store accounts, payment processing, or other services—are discussed and agreed before the build.",
  websiteOffer: {
    compactEligibility: "NYC offer closed. Terms apply to the first 10 eligible projects agreed by November 30, 2026. Subject to scope and capacity.",
    outsideOffer: "Outside the offer or need more? Websites are quoted for your scope.",
    eligibility: "Both website packages are for the first ten eligible New York City business projects agreed by November 30, 2026, subject to scope and capacity.",
    page: "/offer/",
    sections: launchOffer.sections,
    paymentTerms: launchOfferPaymentTerms,
    contentChangeTerms: launchOfferContentChangeTerms,
  },
  care: clientCare,
};
