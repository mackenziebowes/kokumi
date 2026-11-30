import { gaDoc } from "./vs-ga";
import { plausibleDoc } from "./vs-plausible";
import { umamiDoc } from "./vs-umami";

export const comparisonDocs = [umamiDoc, plausibleDoc, gaDoc];

export const vsIndex = {
  path: "/vs",
  description: "Kokumi beside Umami, Plausible, and Google Analytics. The Kokumi column comes from the feature registry.",
  summary:
    "These tools do not answer the same question. Umami and Plausible are dashboards for people. Google Analytics is Google's hosted measurement product. Kokumi counts people and AI agents at your Cloudflare edge. Its dashboard is in progress.",
  stay: "Stay with the tool that already does the job you need this week. Read one comparison before you deploy. Cloudflare Web Analytics and Fathom are later pages and are not written yet.",
  later: [
    { href: "/vs/cloudflare-web-analytics", label: "Cloudflare Web Analytics" },
    { href: "/vs/fathom", label: "Fathom" },
  ],
  faqs: [
    {
      q: "Which comparison should I read?",
      a: "Umami if you run Umami. Plausible if you want hosted privacy analytics. Google Analytics if that is what you have.",
    },
    {
      q: "Is the Kokumi column a promise?",
      a: "No. It is the feature registry, including Planned, In progress, and Needs a decision.",
    },
  ],
};
