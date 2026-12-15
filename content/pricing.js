import { clientCare } from "../client-care.js";
import { launchOffer, launchOfferPaymentTerms, launchOfferContentChangeTerms } from "../seo-offer.js";

export const pricing = {
  path: "/pricing/",
  title: "Website, App & Custom Software Pricing | 4u Digital",
  description: "See prices for custom websites, web apps, Apple apps, and business software from 4u Digital. Agree the full scope and price before building.",
  heading: "Project pricing.",
  intro: "Website packages and starting prices for apps and business tools.",
  modified: "2026-12-15",
  currency: "USD",
  entries: [
    {
      id: "business-website", title: "Custom website", amount: Number(launchOffer.price), kind: "fixed-price",
      summary: "Up to five pages, designed and built for phones first.",
      includes: ["Your services, menu, hours, location, and work", "A contact or request form", "Three months of content changes after launch"],
    },
    {
      id: "website-workflow", title: "Website + booking or ordering", amount: Number(launchOffer.workflowPrice), kind: "fixed-price",
      summary: "The website, plus one complete customer workflow and a staff view.",
      includes: ["Appointment requests or a pickup-order flow", "Staff controls to review and manage requests", "The same website-offer benefits"],
    },
    {
      id: "web-app", title: "Focused web app", amount: 900, kind: "starting-budget",
      summary: "One core user workflow, with accounts and shared data where agreed.",
      includes: ["The screens and access roles for that workflow", "A useful first version for phones and computers", "Additional workflows and integrations scoped separately"],
    },
    {
      id: "apple-app", title: "iPhone / iPad or Mac app", amount: 1200, kind: "starting-budget",
      summary: "One Apple platform and a focused first-release workflow.",
      includes: ["Native screens, testing, and release preparation", "Other platforms, backend, payments, or sync scoped separately", "Submission preparation; store approval is an external review"],
    },
    {
      id: "business-software", title: "Focused business software", amount: 900, kind: "starting-budget",
      summary: "One defined staff workflow, specialist tool, or integration.",
      includes: ["A complete task with a result your team can check", "Data, access, and deployment needs agreed together", "Complex legacy systems, migration, or more workflows quoted separately"],
    },
    {
      id: "additional-work", title: "Additional work", amount: 25, kind: "hourly",
      summary: "Separately agreed improvements, updates, or additional project work.",
      includes: ["The work and hourly arrangement agreed in writing", "Included guarantee changes remain included", "Existing contracted support commitments still apply"],
    },
  ],
  budgetNote: "All figures are in USD. Website prices cover the package scope below. App and software figures are starting prices; additional hourly work must be agreed separately. Your written quote confirms the included work, total price, and timeline.",
  runningCosts: "There is no required maintenance subscription. Any third-party costs—such as domain renewals, hosting, app-store accounts, payment processing, or other services—are discussed and agreed before the build.",
  websiteOffer: {
    compactEligibility: "Website packages are available for new projects, subject to agreed scope and capacity.",
    outsideOffer: "Need more than the package includes? We’ll quote the extra work before building.",
    eligibility: `The $${launchOffer.price} and $${launchOffer.workflowPrice} website packages are available to businesses and individuals. We agree the included work, total price, and timeline in writing before building.`,
    page: "/offer/",
    sections: launchOffer.sections,
    paymentTerms: launchOfferPaymentTerms,
    contentChangeTerms: launchOfferContentChangeTerms,
  },
  care: clientCare,
  hourlySupportExample: "If an optional six-month support agreement uses the $25 standard hourly rate, the 50% discount makes additional changes $12.50/hour during that arrangement. Your contract sets the actual coverage and arrangement.",
};
