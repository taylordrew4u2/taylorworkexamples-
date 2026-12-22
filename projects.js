import { projectVisuals } from "./visuals.js?v=29";
import { projectIdentities } from "./identities.js?v=29";
import { publicRepositories, repositoryVerifiedAt } from "./repository-state.js?v=29";

// The public GitHub snapshot determines which projects are listed, alongside
// the owner-approved Love Story Cinema live-site exception.
// Source links and screenshot provenance stay alongside each project.
export const email = "admin@customtechbuilt4u.com";

// experiment marks focused utilities and development projects for the tools filter.
export const projects = [
  {
    id: "HVACCodeCheck", title: "HVACCodeCheck", category: "web", projectType: "Web application",
    summary: "A searchable HVAC reference and a printable checklist for comparing replacement quotes.",
    stack: ["Next.js", "TypeScript", "Supabase"],
    features: ["Equipment brand directory", "Written scope checklist", "Printable results"],
    repoUrl: publicRepositories.HVACCodeCheck.repoUrl,
    demoUrl: "https://hvaccodecheck.com/quote-check", demoLabel: "Live checklist",
    tone: "slate", experiment: false,
    sources: [publicRepositories.HVACCodeCheck.repoUrl, "https://hvaccodecheck.com/"],
  },
  {
    id: "toographic4u", title: "Too Graphic 4U", category: "web", projectType: "Website",
    summary: "A static storefront prototype with category filters and a shopping bag. Checkout is disconnected.",
    stack: ["HTML", "CSS", "JavaScript"],
    features: ["Mobile navigation", "Clothing categories", "Shopping bag"],
    repoUrl: publicRepositories.toographic4u.repoUrl,
    demoUrl: publicRepositories.toographic4u.homepage, demoLabel: "Storefront demo",
    tone: "dark", experiment: false,
    sources: [publicRepositories.toographic4u.repoUrl],
  },
  {
    id: "LoveStoryCinema",
    title: "Love Story Cinema",
    category: "web",
    projectType: "Website",
    portfolioLabel: "Selected website build",
    summary:
      "A mobile-first wedding-film website with real film previews, adaptive playback, planning guides, and a protected consultation workspace.",
    stack: ["HTML", "CSS", "JavaScript", "Node.js", "Netlify", "PostgreSQL"],
    features: [
      "Two full-length wedding films with adaptive HLS playback",
      "Animated film previews with reduced-motion and still-image fallbacks",
      "Video, phone, text, and email contact preferences",
      "Protected consultation management and private meeting notes",
      "Searchable FAQs and 100 interlinked wedding-planning guides",
    ],
    repoUrl: null,
    codeAvailable: false,
    demoUrl: "https://lovestorycinema.com/",
    demoLabel: "Live site",
    image: "./assets/love-story-cinema/home-desktop.webp",
    imageAlt:
      "Love Story Cinema homepage introducing its wedding films with previews of Haley and Dylan and Gabriella and Joseph.",
    portrait: false,
    tone: "dark",
    badge: "LIVE WEBSITE",
    releaseStatus: "Live website",
    experiment: false,
    modified: "2026-12-09",
    sources: [
      "https://lovestorycinema.com/",
      "https://lovestorycinema.com/",
      "https://lovestorycinema.com/journal/",
      "https://lovestorycinema.com/faq",
    ],
    clientSummary:
      "Help couples explore the films and choose how to contact the filmmaker.",
    demonstrates: [
      "Responsive film-led website design",
      "Adaptive video playback",
      "Public contact and protected management workflows",
      "Searchable static publishing",
    ],
    challenge:
      "Show the filmmaker’s work clearly on phones while making the next conversation easy to request.",
    build:
      "A responsive website with two real wedding films, motion-aware previews, adaptive playback, a searchable journal and FAQ, and a protected consultation workspace.",
    highlights: [
      {
        title: "Explore the films",
        text: "Preview both wedding stories and open either full-length film from the homepage.",
        source: "https://lovestorycinema.com/",
      },
      {
        title: "Choose how to connect",
        text: "Request a video or phone conversation, or choose text or email for an asynchronous reply.",
        source: "https://lovestorycinema.com/",
      },
      {
        title: "Find planning answers",
        text: "Search the FAQs or browse 100 interlinked wedding-film planning guides.",
        source: "https://lovestorycinema.com/journal/",
      },
    ],
    notes:
      "Live website captures from December 9, 2026 preserve the original interface, supplied wedding footage, and logo. Contact requests are reviewed manually; preferred times are not instantly confirmed appointments. No private consultation records are shown, and no public source repository is linked.",
  },
  {
    id: "pixelatedrecordsnyc-old-layout",
    title: "Pixelated Records",
    category: "web",
    summary:
      "A photographic venue website demo with room navigation, a readable drinks menu, and protected controls for updating content.",
    stack: ["Next.js", "React", "TypeScript", "Netlify Blobs", "Sharp"],
    features: [
      "Photo-led room navigation with responsive phone layouts",
      "Accessible drinks menu and shared events/calendar interface",
      "Private drafts, authenticated preview, and publishing controls",
      "Persistent content, uploads, and sessions with conflict protection",
    ],
    repoUrl: "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout",
    demoUrl: "https://pixeated.netlify.app",
    demoLabel: "Live demo",
    image: "./assets/pixelated-records/storefront-desktop.webp",
    imageAlt:
      "Pixelated Records portfolio demo with a nighttime storefront photograph and direct room navigation.",
    portrait: false,
    tone: "dark",
    badge: "PORTFOLIO DEMO",
    releaseStatus: "Live portfolio demo",
    experiment: false,
    modified: "2026-11-16",
    sources: [
      "https://pixeated.netlify.app",
      "https://pixeated.netlify.app/inside",
      "https://pixeated.netlify.app/bar",
      "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout",
      "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout/blob/9c0adc67f688a029c34ff76726e05ef5ab084f11/README.md",
      "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout/blob/9c0adc67f688a029c34ff76726e05ef5ab084f11/src/components/PublicExperience.tsx",
      "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout/blob/9c0adc67f688a029c34ff76726e05ef5ab084f11/src/lib/server/content.ts",
      "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout/blob/9c0adc67f688a029c34ff76726e05ef5ab084f11/src/lib/server/netlify.ts",
    ],
    clientSummary:
      "Explore the room, read the menu, and find venue information from a phone or computer.",
    demonstrates: [
      "Photo-led website design",
      "Responsive room navigation",
      "Accessible menu and event interfaces",
      "Protected content-editing workflows",
    ],
    projectType: "Website",
    challenge:
      "Make a venue's photographs part of a usable website while keeping navigation and menus clear on phones.",
    build:
      "A Next.js and TypeScript website with separate room views, a readable drinks dialog, shared event information, and a protected owner workspace for drafts, previews, and publication.",
    highlights: [
      {
        title: "Look around the room",
        text: "Move between the storefront, record shop, DJ booth, and bar through photographs and direct links.",
        source: "https://pixeated.netlify.app/inside",
      },
      {
        title: "Menus visitors can read",
        text: "Open the drinks menu as accessible text rather than relying on a photograph of the menu.",
        source: "https://pixeated.netlify.app/bar",
      },
      {
        title: "Separate drafts from the public site",
        text: "Content controls keep drafts private until an authenticated editor publishes them.",
        source: "https://github.com/taylordrew4u2/pixelatedrecordsnyc-old-layout/blob/9c0adc67f688a029c34ff76726e05ef5ab084f11/src/lib/server/content.ts",
      },
    ],
    notes:
      "Selected personal portfolio demo, separate from the venue's current production website. The demo has its own content store and an empty event schedule; no client results or current event activity are claimed. Captures preserve the running interface and its edited storefront imagery, including the time-driven sky, without portfolio overlays or recoloring.",
  },
  {
  "id": "FreeScript",
  "title": "FreeScript",
  "category": "desktop",
  "summary": "A free screenplay editor for Mac that handles the layout while you write, with focus mode, local autosave and simple keyboard controls.",
  "stack": [
    "Electron",
    "JavaScript",
    "Vite",
    "PDF.js",
    "MCP"
  ],
  "features": [
    "Screenplay formatting as you type, with Enter and Tab shortcuts",
    "Paste a script or import an editable text-based PDF",
    "Local autosave, undo/redo, scene navigation and search",
    "Fountain, JSON backup and formatted PDF export",
    "Universal Mac DMG with Developer ID signing",
    "Stateless screenplay tools for ChatGPT and Claude"
  ],
  "repoUrl": "https://github.com/taylordrew4u2/FreeScript",
  "demoUrl": "https://github.com/taylordrew4u2/FreeScript/releases/tag/v1.0.3",
  "demoLabel": "Mac download",
  "portrait": false,
  "tone": "dark",
  "badge": "SIGNED MAC APP",
  "experiment": false,
  "sources": [
    "https://github.com/taylordrew4u2/FreeScript",
    "https://github.com/taylordrew4u2/FreeScript/blob/main/README.md",
    "https://github.com/taylordrew4u2/FreeScript/blob/main/src/document.js",
    "https://github.com/taylordrew4u2/FreeScript/blob/main/src/pdf-import.js",
    "https://github.com/taylordrew4u2/FreeScript/blob/main/integrations/README.md"
  ],
  "clientSummary": "Write your screenplay. Let FreeScript handle the formatting.",
  "demonstrates": [
    "Desktop software development",
    "Document import and export",
    "Brand identity and product promotion",
    "AI-tool integration"
  ],
  "projectType": "Mac screenwriting application",
  "challenge": "Keep writers focused on scenes and dialogue by taking care of screenplay margins, spacing and element styling.",
  "build": "An offline Mac editor with screenplay element styling, Enter and Tab shortcuts, focus mode and local autosave, packaged as a signed universal DMG. Paste formatting and text-based PDF import support existing drafts. A separate MCP service exposes screenplay tools to ChatGPT and Claude.",
  "highlights": [
    {
      "title": "Formatting that follows your writing",
      "text": "Scene headings, action and dialogue use screenplay styling automatically. Press Enter for the next element and Tab to change its type.",
      "source": "https://github.com/taylordrew4u2/FreeScript/blob/main/src/document.js"
    },
    {
      "title": "Write on your Mac",
      "text": "Find a scene, revise a line and keep going. Your drafts autosave locally, and the Mac editor works offline.",
      "source": "https://github.com/taylordrew4u2/FreeScript/blob/main/README.md"
    },
    {
      "title": "A coherent product identity",
      "text": "A typewriter logo family, paper-and-ink palette, real captures and captioned promotional videos connect the brand to the working product.",
      "source": "https://github.com/taylordrew4u2/FreeScript/blob/main/README.md"
    }
  ],
  "notes": "Selected personal project. Genuine app captures use fictional sample writing. Promotional compositions are labeled; the campaign photograph is AI-generated. The Mac app is Developer ID signed, not notarized. Scanned PDFs require OCR first; imported formatting should be reviewed. Runtime tested on Apple Silicon, with physical Intel testing pending. Chat tools use a separate stateless hosted service; no automatic Mac/chat sync is included."
},
  {
    id: "BriefBooth.com",
    title: "BriefBooth",
    category: "web",
    summary:
      "A consultation booking platform that brings service options, client questions, and availability together in one shareable link.",
    stack: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL"],
    features: [
      "Shareable booking pages for independent consultants",
      "Custom client questionnaires and consultation types",
      "Weekly availability with client timezone display",
      "Consultant approval for booking requests",
      "Private appointment management and calendar downloads",
    ],
    repoUrl: "https://github.com/taylordrew4u2/BriefBooth.com",
    repoLabel: "Project repository",
    codeAvailable: false,
    demoUrl: "https://briefbooth.com/",
    demoLabel: "Live site",
    image: "./assets/briefbooth/home-desktop.png",
    imageAlt:
      "BriefBooth live website introducing its consultation booking platform and an illustrative consultant booking page.",
    portrait: false,
    tone: "dark",
    badge: "LIVE WEB APP",
    experiment: false,
    sources: [
      "https://briefbooth.com/",
      "https://briefbooth.com/book/demo/",
      "https://briefbooth.com/book/4u-digital",
      "https://github.com/taylordrew4u2/BriefBooth.com",
      "https://github.com/taylordrew4u2/BriefBooth.com/blob/a00d51669d0b65977c800477bc11baede060b7ab/README.md",
    ],
    clientSummary:
      "Let clients explain what they need and request a consultation from one link.",
    demonstrates: [
      "Full-stack business application development",
      "Client intake and booking workflows",
      "Availability and timezone handling",
      "Public and private account experiences",
    ],
    projectType: "Booking web application",
    challenge:
      "Give independent consultants a clear way to learn what a client needs and manage consultation requests without scattered messages.",
    build:
      "A responsive web platform with consultant profiles, custom intake questions, consultation options, availability, and approval-based booking requests. It also powers 4u Digital’s own consultation link.",
    highlights: [
      {
        title: "One client-facing link",
        text: "Bring the consultant’s services, client questions, and available times into one place.",
        source: "https://briefbooth.com/",
      },
      {
        title: "Context before the meeting",
        text: "Collect answers to the consultant’s questions before a consultation is requested.",
        source: "https://briefbooth.com/book/demo/",
      },
      {
        title: "A product used here",
        text: "4u Digital’s consultation button leads to its own published BriefBooth booking page.",
        source: "https://briefbooth.com/book/4u-digital",
      },
    ],
    notes:
      "Live website captures show the public product and built-in demo; no private client or consultant records are shown. The public GitHub repository currently contains a short README rather than the application source. Open the live site to explore the working product.",
  },
  {
    id: "Showrunner-ICanRunAShow",
    title: "I Can Run A Show",
    category: "web",
    summary:
      "A live-show workspace for booking performers, collecting signed contracts, and running cue timers and walk-on music from a phone.",
    stack: ["React", "TypeScript", "Vite", "Turso", "PWA", "crypto-js"],
    features: [
      "Offline show planning and full-screen live mode",
      "On-device photo, PDF, and text schedule import",
      "Client-side encrypted shows and media",
      "Shareable contract signing and live viewer",
    ],
    repoUrl: "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow",
    demoUrl: "https://icanrunashow.com",
    demoLabel: "Live site",
    image: "./assets/showrunner-live-timer.webp",
    imageAlt:
      "I Can Run A Show live cue timer with performer soundboard and running order",
    portrait: false,
    tone: "sage",
    badge: "LIVE WEB APP",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow",
      "https://api.github.com/repos/taylordrew4u2/Showrunner-ICanRunAShow",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/README.md",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/api/sign.ts",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/api/_lib/showWrites.ts",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/demo.gif",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/desktop-show.png",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/contracts.png",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/schedule.png",
      "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/src/utils/encryption.ts",
    ],
    clientSummary: "Book performers, collect signatures, and run a live show.",
    demonstrates: [
      "Application workflow design",
      "Offline-capable interfaces",
      "Client-side data encryption",
      "Contract-signing and API workflows",
    ],
    projectType: "Web application",
    challenge:
      "Bring booking, paperwork, and live show operation into one interface that can work without a reliable venue connection.",
    build:
      "A React and TypeScript PWA with encrypted persistence, on-device schedule import, contract signing, and a full-screen cue timer and soundboard.",
    highlights: [
      {
        title: "Live cues, even offline",
        text: "Run timed cues and walk-on music on your phone.",
        source:
          "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/README.md",
      },
      {
        title: "Account-free contract signing",
        text: "Collect timestamped signatures linked to the exact document.",
        source:
          "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/api/sign.ts",
      },
      {
        title: "Encrypted storage",
        text: "Encrypt uploads and reject saves from outdated tabs.",
        source:
          "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/api/_lib/showWrites.ts",
      },
    ],
    gallery: [
      {
        label: "Live controls",
        image: "./assets/showrunner-live-timer.webp",
        imageAlt: "Live show timer, soundboard, and performer running order",
        width: 960,
        height: 600,
        portrait: false,
        caption: "Running app · Sample data",
        sourceUrl:
          "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/demo.gif",
      },
      {
        label: "Show workspace",
        image: "./assets/showrunner-overview.webp",
        imageAlt: "Show lineup, readiness checklist, flyer, and running order",
        width: 1600,
        height: 1125,
        portrait: false,
        caption: "Production-build screenshot of a sample show workspace.",
        sourceUrl:
          "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/desktop-show.png",
      },
      {
        label: "Contracts & cues",
        image: "./assets/showrunner-contracts.webp",
        imageAlt: "Signed and pending performer contracts",
        width: 660,
        height: 1431,
        portrait: true,
        caption:
          "Performer agreements and timed cues from the running app, using sample data.",
        sourceUrl:
          "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/contracts.png",
        companion: {
          image: "./assets/showrunner-schedule.webp",
          imageAlt: "Show schedule with timed cues and running order",
          width: 660,
          height: 1431,
          sourceUrl:
            "https://github.com/taylordrew4u2/Showrunner-ICanRunAShow/blob/main/docs/screenshots/schedule.png",
        },
      },
    ],
    notes:
      "Screens show the running app with sample show data. A production workspace requires signing in.",
  },
  {
    id: "The-Bit-Binder",
    title: "The BitBinder",
    category: "ios",
    summary:
      "A native iOS notebook for stand-up comedians: capture ideas, record and transcribe sets, import source material, and organize stage-ready set lists.",
    stack: [
      "Swift",
      "SwiftUI",
      "SwiftData",
      "CloudKit",
      "AVFoundation",
      "Speech",
      "Vision",
    ],
    features: [
      "Audio recording and speech transcription",
      "Reviewable document, image, and text import",
      "Private iCloud sync, backups, and trash recovery",
      "Writing assistant with local and optional AI backends",
      "Siri and Shortcuts capture with library search",
    ],
    repoUrl: "https://github.com/taylordrew4u2/The-Bit-Binder",
    demoUrl: "https://apps.apple.com/us/app/the-bitbinder/id6756085897",
    demoLabel: "App Store",
    image: "./assets/bitbinder-legacy-home.webp",
    imageAlt:
      "The BitBinder native iPhone home screen from an earlier App Store release",
    portrait: true,
    tone: "peach",
    badge: "APP STORE",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/The-Bit-Binder",
      "https://api.github.com/repos/taylordrew4u2/The-Bit-Binder",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/README.md",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/thebitbinder/Services/ImportReviewViewModel.swift",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/thebitbinder/thebitbinderApp.swift",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/docs/media/screenshot-home.png",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/docs/media/screenshot-roast-target.png",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/docs/media/screenshot-settings.png",
      "https://github.com/taylordrew4u2/The-Bit-Binder/blob/48e78c25d1d46bd8443cc19c7df37754d0570a8d/thebitbinder/AppIntents/BitBinderIntents.swift",
    ],
    clientSummary:
      "Capture ideas, transcribe recordings, import notes, and build set lists.",
    demonstrates: [
      "Native iOS development",
      "Audio recording and transcription",
      "On-device text import",
      "Private cloud sync",
      "App Store delivery",
    ],
    projectType: "iOS app",
    challenge:
      "Organize material spread across notes, recordings, photos, and PDFs in a single native app.",
    build:
      "A SwiftUI app with SwiftData and CloudKit, audio recording, speech recognition, OCR and document import, a review queue, and set-list tools.",
    highlights: [
      {
        title: "Reviewable imports",
        text: "Extract text from documents and images, then review it.",
        source:
          "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/thebitbinder/Services/ImportReviewViewModel.swift",
      },
      {
        title: "Native audio tools",
        text: "Record sets and turn audio into searchable writing material.",
        source:
          "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/README.md",
      },
      {
        title: "Cloud storage and recovery",
        text: "Private iCloud storage, backups, and recoverable trash.",
        source:
          "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/thebitbinder/thebitbinderApp.swift",
      },
    ],
    gallery: [
      {
        label: "Capture & writing",
        image: "./assets/bitbinder-legacy-home.webp",
        imageAlt:
          "BitBinder home with capture, writing, and record-set entry points",
        width: 600,
        height: 1299,
        portrait: true,
        caption: "Earlier App Store release · Workflow from current source",
        sourceUrl:
          "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/docs/media/screenshot-home.png",
        workflow: [
          "Document or image",
          "Extract text",
          "Review material",
          "Writing library",
          "Add to set list",
        ],
      },
      {
        label: "Sync & recovery",
        image: "./assets/bitbinder-legacy-settings.webp",
        imageAlt:
          "BitBinder settings with iCloud sync, privacy, and trash controls",
        width: 600,
        height: 1299,
        portrait: true,
        caption:
          "Earlier App Store settings screen. Current import and transcription workflows are described from the source.",
        sourceUrl:
          "https://github.com/taylordrew4u2/The-Bit-Binder/blob/main/docs/media/screenshot-settings.png",
      },
    ],
    notes:
      "Images are from an earlier App Store release. They show capture and settings screens; import review and transcription capabilities are verified from the current source. Speech recognition may use Apple services depending on availability.",
  },
  {
    id: "the-trip-handler",
    title: "The Trip Handler",
    category: "web",
    summary:
      "A group-trip platform with private invitations, applications, approvals, lodging, meals, itineraries, shared expenses, and Stripe payments.",
    stack: [
      "Next.js",
      "TypeScript",
      "Prisma",
      "PostgreSQL",
      "Stripe",
      "NextAuth",
      "Resend",
    ],
    features: [
      "Invite links and approval workflow",
      "Bedmate approvals and phased meal voting",
      "Itinerary comments and shared-board reactions",
      "Email notifications and expense coordination",
      "Stripe Checkout and signed webhook handling",
    ],
    repoUrl: "https://github.com/taylordrew4u2/the-trip-handler",
    demoUrl: "https://the-trip-handler.vercel.app",
    demoLabel: "Live site",
    image: "./assets/triphandler-overview.webp",
    imageAlt:
      "Trip Handler member dashboard showing a sample trip and payment status",
    portrait: false,
    tone: "blue",
    badge: "LIVE WEB APP",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/the-trip-handler",
      "https://api.github.com/repos/taylordrew4u2/the-trip-handler",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/README.md",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/lib/authz.ts",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/app/api/webhooks/stripe/route.ts",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/docs/screenshots/dashboard.png",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/docs/screenshots/my-trips.png",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/docs/screenshots/meals.png",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/main/app/actions/payments.ts",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/50e8bb807c50d7acc09ca7d209c36cc7c276e8dc/app/actions/meals.ts",
      "https://github.com/taylordrew4u2/the-trip-handler/blob/50e8bb807c50d7acc09ca7d209c36cc7c276e8dc/app/actions/sleeping.ts",
    ],
    clientSummary:
      "Invite participants, coordinate a group trip, and collect payments.",
    demonstrates: [
      "Authentication and permissions",
      "Multi-step approval workflows",
      "Database-backed coordination",
      "Stripe payment integration",
    ],
    projectType: "Web application",
    challenge:
      "Coordinate applications, lodging, meals, schedules, expenses, and participant payments in one shared trip workspace.",
    build:
      "A Next.js application with private invitations, organizer and bedmate approvals, meal voting, shared discussions, PostgreSQL and Prisma, and Stripe Checkout with signed webhooks.",
    highlights: [
      {
        title: "Permissions and approvals",
        text: "Server checks control membership and access to each trip.",
        source:
          "https://github.com/taylordrew4u2/the-trip-handler/blob/main/lib/authz.ts",
      },
      {
        title: "Shared planning",
        text: "Agree on bedmates, vote on meals, and discuss the itinerary.",
        source:
          "https://github.com/taylordrew4u2/the-trip-handler/blob/main/README.md",
      },
      {
        title: "Stripe payments",
        text: "Server-priced checkout and verified payment events update participant status.",
        source:
          "https://github.com/taylordrew4u2/the-trip-handler/blob/main/app/api/webhooks/stripe/route.ts",
      },
    ],
    gallery: [
      {
        label: "Trip dashboard",
        image: "./assets/triphandler-overview.webp",
        imageAlt:
          "Member dashboard for a sample cabin trip with payment-due action",
        width: 1600,
        height: 1000,
        portrait: false,
        caption: "Running app · Seeded demo trip",
        sourceUrl:
          "https://github.com/taylordrew4u2/the-trip-handler/blob/main/docs/screenshots/dashboard.png",
      },
      {
        label: "Approvals",
        image: "./assets/triphandler-approvals.webp",
        imageAlt:
          "Organizer dashboard with trip invitations, applicants, and payment statuses",
        width: 1600,
        height: 1000,
        portrait: false,
        caption:
          "Organizer invitations and applicant statuses, shown with seeded demo data.",
        sourceUrl:
          "https://github.com/taylordrew4u2/the-trip-handler/blob/main/docs/screenshots/my-trips.png",
      },
      {
        label: "Shared plans",
        image: "./assets/triphandler-meals.webp",
        imageAlt: "Trip meal plans with voting bars and dietary tags",
        width: 1600,
        height: 1000,
        portrait: false,
        caption:
          "Meal plans, votes, and dietary needs from a seeded demo trip.",
        sourceUrl:
          "https://github.com/taylordrew4u2/the-trip-handler/blob/main/docs/screenshots/meals.png",
      },
    ],
    notes:
      "Screenshots come from the running application with seeded demo data. The public site leads to sign-in; screenshots do not represent a real payment transaction.",
  },
  {
    id: "Role-Call",
    title: "RoleCall",
    category: "web",
    summary:
      "A full-stack filmmaking workspace that turns screenplays into cast and shot lists, then brings the crew together with project roles and published production documents.",
    stack: ["Next.js", "TypeScript", "Clerk", "Drizzle", "PostgreSQL"],
    features: [
      "Script-to-cast and shot-list workflows",
      "Project invites and access control",
      "Draft-to-published screenplay workflow",
    ],
    repoUrl: "https://github.com/taylordrew4u2/Role-Call",
    demoUrl: "https://rolecall.space",
    demoLabel: "Live site",
    image: "./assets/rolecall.svg",
    imageAlt: "RoleCall dashboard UI preview with project and series cards",
    portrait: false,
    tone: "slate",
    badge: "UI PREVIEW",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/Role-Call",
      "https://api.github.com/repos/taylordrew4u2/Role-Call",
      "https://github.com/taylordrew4u2/Role-Call/blob/main/README.md",
    ],
    clientSummary:
      "A filmmaking workspace for turning scripts into cast and shot lists, managing project roles, and publishing approved drafts.",
    projectType: "Web application",
    demonstrates: [
      "Script-processing workflows",
      "Team permissions",
      "Draft publication",
    ],
    challenge:
      "Move a filmmaking team from screenplay text to a shared plan for casting, shots, crew roles, and scheduling.",
    build:
      "A Next.js application with screenplay parsing, shot-list generation, Clerk sign-in, project membership and roles, and PostgreSQL persistence.",
    notes:
      "The image is a repository UI preview, not a running-app screenshot. The public marketing site is live; the production workspace requires signing in.",
  },
  {
    id: "Bill-Spilt",
    title: "BillSpilt",
    category: "web",
    summary:
      "An installable roommate expense app that works offline, protects personal numbers, and settles household debts with fewer payments.",
    stack: ["Next.js", "React", "TypeScript", "PostgreSQL", "Dexie", "PWA"],
    features: [
      "Shared expenses and household balances",
      "Debt settlement planning",
      "Offline persistence and sync",
    ],
    repoUrl: "https://github.com/taylordrew4u2/Bill-Spilt",
    demoUrl: "https://billspilt.com",
    demoLabel: "Live site",
    image: "./assets/billspilt-overview.webp",
    imageAlt:
      "BillSpilt household balances with demonstration roommate expenses",
    portrait: true,
    tone: "yellow",
    badge: "LIVE WEB APP",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/Bill-Spilt",
      "https://api.github.com/repos/taylordrew4u2/Bill-Spilt",
      "https://github.com/taylordrew4u2/Bill-Spilt/blob/main/README.md",
    ],
    clientSummary:
      "An installable expense app for roommates to split costs, track balances, and plan settlement payments—even offline.",
    projectType: "Web application",
    demonstrates: [
      "Offline data and sync",
      "Expense calculations",
      "Payment-link workflows",
    ],
    challenge:
      "Keep household expenses, unequal splits, and outstanding balances understandable across several roommates and devices.",
    build:
      "A Next.js PWA with local Dexie storage, a sync queue, PostgreSQL, balance calculations, and settlement suggestions with payment links.",
  },
  {
    id: "MyGigCalendar",
    title: "My Gig Calendar",
    category: "ios",
    summary:
      "A native calendar for live performers that syncs gigs across devices, publishes a fan calendar, and turns show details into promotional flyers.",
    stack: [
      "Swift",
      "SwiftUI",
      "Core Data",
      "CloudKit",
      "EventKit",
      "StoreKit",
    ],
    features: [
      "Private gig sync and public fan calendar",
      "Shareable promotional flyers",
      "iCalendar feed and system calendar integration",
    ],
    repoUrl: "https://github.com/taylordrew4u2/MyGigCalendar",
    demoUrl: "https://apps.apple.com/us/app/my-gig-calendar/id6760590068",
    demoLabel: "App Store",
    image: "./assets/gigcalendar-native-calendar.webp",
    imageAlt:
      "My Gig Calendar native iPhone calendar with upcoming performance dates",
    portrait: true,
    tone: "blue",
    badge: "APP STORE",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/MyGigCalendar",
      "https://api.github.com/repos/taylordrew4u2/MyGigCalendar",
      "https://github.com/taylordrew4u2/MyGigCalendar/blob/main/README.md",
    ],
    clientSummary:
      "An iOS app for live performers to manage their gigs, publish dates for fans, and create promotional flyers.",
    demonstrates: [
      "Native iOS development",
      "Device and cloud sync",
      "Public web integration",
      "Calendar feeds",
      "App Store delivery",
    ],
    projectType: "iOS app",
    challenge:
      "Let a performer manage gig information across their devices, a fan calendar, calendar subscriptions, and promotional assets.",
    build:
      "A SwiftUI app using Core Data and CloudKit, a public web calendar, an iCalendar feed, and flyer generation.",
  },
  {
    id: "bleepkit",
    title: "BleepKit",
    category: "ios",
    summary:
      "An iOS tool for social creators with on-device transcription, captions, profanity detection, and censor layers.",
    stack: ["Swift"],
    features: [
      "On-device transcription and captions",
      "Profanity detection and censor layers",
    ],
    repoUrl: "https://github.com/taylordrew4u2/bleepkit",
    demoUrl: null,
    demoLabel: "Live site",
    image: null,
    imageAlt: "",
    portrait: false,
    tone: "peach",
    badge: "SOURCE AVAILABLE",
    experiment: true,
    sources: [
      "https://github.com/taylordrew4u2/bleepkit",
      "https://api.github.com/repos/taylordrew4u2/bleepkit",
    ],
  },
  {
    id: "dictype",
    title: "DicType",
    category: "desktop",
    summary:
      "A native macOS dictation app that types spoken text into other applications one character at a time with a natural cadence.",
    stack: ["Swift", "SwiftUI"],
    features: [
      "Streaming dictation",
      "Real synthesized keystrokes",
      "Configurable typing cadence",
    ],
    repoUrl: "https://github.com/taylordrew4u2/dictype",
    demoUrl: null,
    demoLabel: "Live site",
    image: null,
    imageAlt: "",
    portrait: false,
    tone: "slate",
    badge: "SOURCE AVAILABLE",
    experiment: true,
    sources: [
      "https://github.com/taylordrew4u2/dictype",
      "https://api.github.com/repos/taylordrew4u2/dictype",
      "https://github.com/taylordrew4u2/dictype/blob/main/README.md",
    ],
  },
  {
    id: "micro-short-website",
    title: "Micro-short Film Website",
    category: "web",
    projectType: "Website",
    summary:
      "A cinematic promotional website for the short film Oh Shit, Did We Just Kill a Guy?, with festival recognition, stills, cast, and crew.",
    stack: ["HTML", "CSS", "JavaScript", "Vercel"],
    demonstrates: ["Responsive website design", "Hash-based navigation", "Dependency-free frontend"],
    features: [
      "Responsive film promotion",
      "Festival and award gallery",
      "Cast, crew, and contact sections",
    ],
    repoUrl: "https://github.com/taylordrew4u2/micro-short-website",
    demoUrl: "https://micro-short-website.vercel.app",
    demoLabel: "Live site",
    image: "./assets/microshort.webp",
    imageAlt: "The promotional homepage for Oh Shit, Did We Just Kill a Guy?",
    portrait: false,
    tone: "peach",
    badge: "LIVE WEB APP",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/micro-short-website",
      "https://api.github.com/repos/taylordrew4u2/micro-short-website",
      "https://github.com/taylordrew4u2/micro-short-website/blob/main/README.md",
    ],
  },
  {
    id: "nycstandupopenmicmaster",
    title: "NYC Open Mic Master List",
    category: "web",
    summary:
      "A searchable New York City directory that brings scheduled source imports, a five-borough map, community corrections, and verified host updates into one place.",
    stack: ["Python", "FastAPI", "PostgreSQL", "SQLite", "JavaScript", "OpenStreetMap", "Vercel", "Docker"],
    features: [
      "Search by day, date, borough, entry fee, signup method, and host status",
      "Custom JavaScript map over OpenStreetMap tiles with grouped pins and touch gestures",
      "Scheduled imports from ten source adapters with review before publishing",
      "Source links, last-checked times, conflict warnings, and retained data after failed updates",
      "Community corrections, inactive reports, and new-listing submissions",
      "Admin-approved host accounts with editing limited to their own listings",
      "PostgreSQL production storage, SQLite local operation, and GitHub OIDC scheduled syncs",
    ],
    repoUrl: "https://github.com/taylordrew4u2/nycstandupopenmicmaster",
    demoUrl: "https://nycopenmicmasterlist.com",
    demoLabel: "Live site",
    image: "./assets/nyc-open-mic-master-list/product-banner.jpg",
    imageAlt:
      "NYC Open Mic Master List supplied promotional banner with illustrative phone mockups showing a map and directory.",
    portrait: false,
    tone: "sage",
    badge: "LIVE WEB APP",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/nycstandupopenmicmaster",
      "https://api.github.com/repos/taylordrew4u2/nycstandupopenmicmaster",
      "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/README.md",
      "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/assets/map.js",
      "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/app/main.py",
      "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/app/community.py",
      "https://nycopenmicmasterlist.com",
    ],
    clientSummary:
      "Help people find the right event while giving the people who run the directory a clear way to review imports, corrections, and host updates.",
    demonstrates: [
      "Searchable public directories and location-based browsing",
      "Scheduled data imports and review workflows",
      "Customer submissions and permission-based accounts",
      "Responsive interfaces backed by a Python API and database",
    ],
    projectType: "Directory web application",
    challenge:
      "Bring scattered event schedules into a useful directory without letting a failed import, conflicting source, or missing row silently replace reliable information.",
    build:
      "A responsive directory with search, filters, a custom map, scheduled source imports, and a private review workspace. Community submissions go to review, while approved hosts can maintain only the listings they own.",
    highlights: [
      {
        title: "Find the right listing",
        text: "Search by date, borough, fee, and signup method, then check the listing’s schedule and source information.",
        source: "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/README.md",
      },
      {
        title: "Review before publishing",
        text: "Preview a new source before approval and flag conflicting or missing records instead of silently deleting or overwriting them.",
        source: "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/app/main.py",
      },
      {
        title: "Give hosts the right access",
        text: "Review ownership claims and invite approved hosts to update their own listings, with changes checked against their access.",
        source: "https://github.com/taylordrew4u2/nycstandupopenmicmaster/blob/78e9f485613eff9eb1a76f1a93e1e1264284f4a6/app/community.py",
      },
    ],
  },
  {
    id: "Open-Micer-Timer",
    title: "Open Micer Timer",
    category: "ios",
    summary:
      "A SwiftUI stage timer for open mics that tracks time on stage and gives the performer the light.",
    stack: ["Swift", "SwiftUI"],
    features: ["Stage countdown", "Performer timing cue"],
    repoUrl: "https://github.com/taylordrew4u2/Open-Micer-Timer",
    demoUrl: "https://apps.apple.com/us/app/open-micer-timer/id6756205253",
    demoLabel: "App Store",
    image: null,
    imageAlt: "",
    portrait: false,
    tone: "yellow",
    badge: "APP STORE",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/Open-Micer-Timer",
      "https://api.github.com/repos/taylordrew4u2/Open-Micer-Timer",
      "https://apps.apple.com/us/app/open-micer-timer/id6756205253",
    ],
  },
  {
    id: "PinsAndNeedlesComedyWebsite",
    title: "Pins & Needles Comedy",
    category: "web",
    summary:
      "A public website and control center for a New York comedy show, connecting audience submissions and live stage operations.",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    features: [
      "Public show page and editable content",
      "Producer queues and synchronized projector display",
      "Timed performer sets and question slots",
      "Scheduled audience submissions and drink-menu modes",
    ],
    repoUrl: "https://github.com/taylordrew4u2/PinsAndNeedlesComedyWebsite",
    demoUrl: "https://pinsandneedlescomedy.com",
    demoLabel: "Live website",
    image: "./assets/pinsneedles.webp",
    imageAlt:
      "The Pins & Needles Comedy homepage with show branding and navigation",
    portrait: false,
    tone: "peach",
    badge: "LIVE WEBSITE",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/PinsAndNeedlesComedyWebsite",
      "https://api.github.com/repos/taylordrew4u2/PinsAndNeedlesComedyWebsite",
      "https://github.com/taylordrew4u2/PinsAndNeedlesComedyWebsite/blob/main/README.md",
      "https://github.com/taylordrew4u2/PinsAndNeedlesComedyWebsite/blob/36d86ff5006afe23d2b1a9b4f030f1baa07085e3/src/app/admin/run-show/ControlCenter.tsx",
      "https://github.com/taylordrew4u2/PinsAndNeedlesComedyWebsite/blob/36d86ff5006afe23d2b1a9b4f030f1baa07085e3/src/lib/segment.ts",
      "https://github.com/taylordrew4u2/PinsAndNeedlesComedyWebsite/blob/36d86ff5006afe23d2b1a9b4f030f1baa07085e3/src/app/bad-decisions/page.tsx",
    ],
    clientSummary:
      "A live comedy website with audience submissions, timed performer sets, producer controls, and a synchronized projector display.",
    demonstrates: [
      "Public website development",
      "Admin content editing",
      "Audience submission workflows",
      "Live dashboard and display integration",
    ],
    projectType: "Website",
    challenge:
      "Connect a public show website to private producer controls and a public live audience display.",
    build:
      "A Next.js website with editable show content, scheduled audience submissions, producer selection queues, timed sets and question slots, drink-menu modes, and a synchronized projector display.",
  },
  {
    id: "usbmic",
    title: "SobStage",
    category: "desktop",
    summary:
      "A cross-platform recorder that combines up to eight USB microphones into separate audio tracks, a summed mix, and one live monitor mix.",
    stack: ["C++17", "JUCE", "CMake", "CoreAudio", "WASAPI", "ALSA"],
    features: [
      "Independent-clock drift correction",
      "Multitrack recording and live monitoring",
      "Headphone output routing and aligned recording stems",
      "Crash recovery and loudness export",
    ],
    repoUrl: "https://github.com/taylordrew4u2/usbmic",
    demoUrl: null,
    demoLabel: "Live site",
    image: "./assets/sobstage.webp",
    imageAlt:
      "SobStage desktop recorder with microphone channels and recording controls",
    portrait: false,
    tone: "dark",
    badge: "SOURCE AVAILABLE",
    experiment: true,
    sources: [
      "https://github.com/taylordrew4u2/usbmic",
      "https://api.github.com/repos/taylordrew4u2/usbmic",
      "https://github.com/taylordrew4u2/usbmic/blob/main/README.md",
      "https://github.com/taylordrew4u2/usbmic/blob/5c64a7da3ef2a47603c17564e66f4610da8f3154/Source/Core/OutputDeviceSelector.cpp",
      "https://github.com/taylordrew4u2/usbmic/blob/5c64a7da3ef2a47603c17564e66f4610da8f3154/Source/Core/StemAligner.h",
      "https://github.com/taylordrew4u2/usbmic/releases/tag/v1.13.25",
    ],
    notes:
      "Source reviewed at v1.13.25. Physical-microphone validation is still in progress.",
  },
  {
    id: "taylordrewwebsite",
    title: "Taylor Drew Comedy",
    category: "web",
    projectType: "Website",
    clientSummary: "A personal comedian website with retro desktop navigation, photos, show dates, and a playable game.",
    summary:
      "A comedian's personal website presented as a retro desktop, with show dates, a photo viewer, a browser game, and editable content.",
    stack: ["JavaScript", "Node.js", "CSS", "Vercel Blob"],
    features: [
      "Retro desktop navigation with direct page links",
      "Photo viewer and playable browser game",
      "Owner-editable copy, photos, links, and show dates",
    ],
    repoUrl: "https://github.com/taylordrew4u2/taylordrewwebsite",
    demoUrl: "https://www.taylordrew4u.com/",
    demoLabel: "Live site",
    image: null,
    imageAlt: "",
    portrait: false,
    tone: "blue",
    badge: "LIVE WEBSITE",
    releaseStatus: "Live personal website",
    modified: "2026-12-20",
    experiment: false,
    sources: [
      "https://www.taylordrew4u.com/",
      "https://github.com/taylordrew4u2/taylordrewwebsite",
      "https://api.github.com/repos/taylordrew4u2/taylordrewwebsite",
      "https://github.com/taylordrew4u2/taylordrewwebsite/blob/main/README.md",
    ],
    challenge:
      "Give a personal comedy website its own character while keeping shows, photos, and contact easy to find.",
    build:
      "A server-rendered website with desktop-style windows, direct page navigation, a photo viewer, a playable game, and protected content editing. The live contact form prepares an email draft; it does not send a message automatically.",
  },
  {
    id: "tlcmassagewellness",
    title: "TLC Massage Wellness",
    category: "web",
    projectType: "Website",
    clientSummary: "A wellness website with appointment requests and practical owner controls.",
    summary:
      "A booking website with an owner-editable admin panel for site content, treatments, staff, intake questions, and appointment requests.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Vercel Blob"],
    features: [
      "Treatment-aware booking requests",
      "Accept or decline workflow",
      "Editable public content and team",
    ],
    repoUrl: "https://github.com/taylordrew4u2/tlcmassagewellness",
    demoUrl: null,
    demoLabel: "Live site",
    image: null,
    imageAlt: "",
    portrait: false,
    tone: "sage",
    badge: "SOURCE AVAILABLE",
    experiment: false,
    sources: [
      "https://github.com/taylordrew4u2/tlcmassagewellness",
      "https://api.github.com/repos/taylordrew4u2/tlcmassagewellness",
      "https://github.com/taylordrew4u2/tlcmassagewellness/blob/main/README.md",
    ],
  },
  {
    id: "vlognudge",
    title: "VlogNudge",
    category: "ios",
    summary:
      "An ADHD-aware video journal that uses on-device context to nudge creators to film one short clip at a time.",
    stack: [
      "Swift",
      "SwiftUI",
      "SwiftData",
      "CloudKit",
      "ActivityKit",
      "WidgetKit",
    ],
    features: [
      "Deterministic context-aware reminder scoring",
      "Local notification scheduling",
      "Live Activity and widgets",
      "Photos album capture workflow",
    ],
    repoUrl: "https://github.com/taylordrew4u2/vlognudge",
    demoUrl: null,
    demoLabel: "Live site",
    image: null,
    imageAlt: "",
    portrait: false,
    tone: "dark",
    badge: "SOURCE AVAILABLE",
    experiment: true,
    sources: [
      "https://github.com/taylordrew4u2/vlognudge",
      "https://api.github.com/repos/taylordrew4u2/vlognudge",
      "https://github.com/taylordrew4u2/vlognudge/blob/main/README.md",
    ],
  },
].filter((project) => Object.hasOwn(publicRepositories, project.id) || project.id === "LoveStoryCinema");

// Keep visual evidence separate from the project copy and merge it into canonical entries.
for (const project of projects) {
  const visual = projectVisuals[project.id];
  if (!visual) continue;
  Object.assign(project, visual);
  Object.assign(project, projectIdentities[project.id]);
  if (visual.previewContext) project.previewContext = visual.previewContext;
  const visualSources = (project.gallery || []).flatMap((frame) =>
    [frame.sourceUrl, frame.companion?.sourceUrl].filter(Boolean),
  );
  project.sources = [...new Set([...project.sources, ...visualSources, project.iconSource].filter(Boolean))];
}

// Attach verified public repository status when a repository is available.
for (const project of projects) {
  const repository = publicRepositories[project.id];
  project.repositoryVerifiedAt = repository?.verifiedAt || (repository ? repositoryVerifiedAt : null);
  project.sourceAvailable = Boolean(repository);
  project.repositoryArchived = repository?.archived || false;
  project.repositoryHead = repository?.headSha || null;
  project.repositoryUpdatedAt = repository?.pushedAt || null;
  project.documentationUrl = repository
    ? `${repository.repoUrl}${repository.readmeAvailable ? "#readme" : ""}`
    : null;
  if (repository?.archived) {
    project.notes = [project.notes, "The source repository is archived; this remains a completed work example."].filter(Boolean).join(" ");
  }
}

const featuredIds = [
  "Showrunner-ICanRunAShow",
  "The-Bit-Binder",
  "the-trip-handler",
  "Bill-Spilt",
  "Role-Call",
  "MyGigCalendar",
];
export const featuredProjects = featuredIds.map((id) =>
  projects.find((project) => project.id === id),
).filter(Boolean);

/** Return projects matching a platform (or tools) and every search term. */
export function filterProjects(collection, category = "all", query = "") {
  const selectedCategory = category.trim().toLowerCase();
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return collection.filter((project) => {
    const matchesCategory =
      selectedCategory === "all" ||
      (selectedCategory === "tools"
        ? project.experiment === true
        : project.category === selectedCategory);
    const searchText = [
      project.id,
      project.title,
      project.summary,
      project.purpose || "",
      ...(project.workflows || []),
      project.category,
      ...project.stack,
    ]
      .join(" ")
      .toLowerCase();
    return matchesCategory && terms.every((term) => searchText.includes(term));
  });
}
