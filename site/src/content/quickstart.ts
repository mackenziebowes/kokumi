import { sectionWeight, type MinimapSection } from "../domain/doc-minimap";
import type { CommandScope, ExpectedSignal } from "../domain/doc-code";
import { site } from "./site";

export const quickstartPath = "/docs/quickstart";

export type Run = string | { text: string; href?: string; code?: boolean; feature?: string };

export const scriptTag = '<script src="/visit.js" defer></script>';

export const namedBody = `{
  "label": "post",
  "title": "How we run a crew of AI agents",
  "publishedAt": "2026-10-18T16:00:00Z"
}`;

const readme = `${site.githubUrl}#readme`;

export const quickstartLead: Run[] = [
  "Add one script tag on your site. The script records the view, the dwell, and the scroll. You run the Worker on your own Cloudflare account. Worker setup is on ",
  { href: "/docs/self-hosting", text: "Self-hosting" },
  ".",
];

export type CopySection = {
  id: string;
  heading: string;
  paragraphs: Run[][];
  code?: string;
  scope?: CommandScope;
  expectedSignal?: ExpectedSignal;
};

export const scriptSection: CopySection = {
  id: "add-the-script",
  heading: "Add the script",
  code: scriptTag,
  scope: { kind: "embed" },
  expectedSignal: { code: "HTTP 204", proof: "Beacon posts to /api/hit and /api/engaged" },
  paragraphs: [
    ["Serve the page script from your site and load it on each page you count."],
    [
      "It posts to ",
      { text: "/api/hit", code: true },
      " and ",
      { text: "/api/engaged", code: true },
      " on the same origin. Use ",
      { text: "/visit.js", code: true },
      " when the file sits at the site root.",
    ],
  ],
};

export const quickstartSections: CopySection[] = [
  {
    id: "view-dwell-scroll",
    heading: "View, dwell, and scroll",
    paragraphs: [
      [
        "On load, ",
        { text: "/api/hit", code: true },
        " gets the view: the path, a ",
        { text: "ref", code: true },
        " or ",
        { text: "utm_source", code: true },
        " tag when the link has one, and the referring host.",
      ],
      [
        "Dwell is how long the page was in view, in milliseconds. Scroll is the deepest point reached, from 0 to 100. Both go to ",
        { text: "/api/engaged", code: true },
        " when the page is hidden or the reader leaves.",
      ],
      [
        "The script sets no cookie. The view id stays in the page's memory. A browser that sends Do Not Track sends nothing. What a view row keeps is on ",
        { href: "/docs/data-and-privacy", text: "Data and privacy" },
        ".",
      ],
    ],
  },
  {
    id: "name-the-page",
    heading: "Name the page",
    code: namedBody,
    scope: { kind: "embed" },
    expectedSignal: { code: "HTTP 204", proof: "Named post record stored alongside view" },
    paragraphs: [
      [
        "The page may pass a label, a title, and a publish time via ",
        { text: '<meta name="kokumi:label">', code: true },
        ", ",
        { text: '<meta name="kokumi:publishedAt">', code: true },
        ", and ",
        { text: '<meta name="kokumi:title">', code: true },
        " tags read by ",
        { text: "visit.js", code: true },
        " onto that same ",
        { text: "/api/hit", code: true },
        " body.",
      ],
      [
        "The label is ",
        { text: "post", code: true },
        ", ",
        { text: "product", code: true },
        ", or ",
        { text: "offer", code: true },
        ". ",
        { text: "publishedAt", code: true },
        " is the publish time the page sends, as an ISO time with a zone. Kokumi stores that as its own record for the path. A page that sends nothing stays a page. A title is kept when a label or a publish time comes with it. A later request that omits a field leaves the stored value in place.",
      ],
      ["The view, the dwell, and the scroll are recorded either way. The named record is a separate row."],
      [
        "Day 1, day 7, and day 30 against your own median are scored in the CLI and dashboard. ",
        { href: "/features/post-scorecard", text: "Post scorecard", feature: "post-scorecard" },
        ".",
      ],
    ],
  },
  {
    id: "next",
    heading: "Next",
    paragraphs: [
      [
        "Read the counts from the ",
        { href: "/docs/api", text: "API reference" },
        ". Schema steps for a deploy today are in the ",
        { href: readme, text: "repository README" },
        ". A one-click deploy button is planned. ",
        { href: "/deploy", text: "Deploy", feature: "deploy" },
        ".",
      ],
    ],
  },
];

export const quickstartMinimapSections: MinimapSection[] = [
  scriptSection,
  ...quickstartSections,
].map((s, i) => ({
  id: s.id,
  heading: s.heading,
  index: i + 1,
  hasCode: Boolean(s.code),
  hasTable: false,
  weight: sectionWeight({ paragraphs: s.paragraphs.length, hasCode: Boolean(s.code) }),
}));
