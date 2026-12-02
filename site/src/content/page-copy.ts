import type { PageCopy } from "../domain/page-copy";
import { featuresApiPage } from "./pages/features-api";
import { featuresCliPage } from "./pages/features-cli";
import { featuresGoalsPage } from "./pages/features-goals";
import { featuresImportPage } from "./pages/features-import";
import { featuresCampaignLinksPage } from "./pages/features-campaign-links";
import { featuresDataHealthPage } from "./pages/features-data-health";
import { featuresPostScorecardPage } from "./pages/features-post-scorecard";
import { featuresDigestPage } from "./pages/features-digest";
import { featuresMultiSitePage } from "./pages/features-multi-site";
import { featuresShareLinksPage } from "./pages/features-share-links";
import { securityPage } from "./pages/security";
import { integrationsPage } from "./pages/integrations";
import { glossaryPage } from "./pages/glossary";
import { solutionsPage } from "./pages/solutions";
import { solutionsWritersPage } from "./pages/solutions-writers";
import { solutionsPublishersPage } from "./pages/solutions-publishers";
import { solutionsSmallBusinessPage } from "./pages/solutions-small-business";
import { solutionsAgenciesPage } from "./pages/solutions-agencies";
import { solutionsDevelopersPage } from "./pages/solutions-developers";
import { openSourcePage } from "./pages/open-source";
import { aboutPage } from "./pages/about";
import { deployPage } from "./pages/deploy";

export const allPageCopy: readonly PageCopy[] = [
  featuresApiPage,
  featuresCliPage,
  featuresGoalsPage,
  featuresImportPage,
  featuresCampaignLinksPage,
  featuresDataHealthPage,
  featuresPostScorecardPage,
  featuresDigestPage,
  featuresMultiSitePage,
  featuresShareLinksPage,
  securityPage,
  integrationsPage,
  glossaryPage,
  solutionsPage,
  solutionsWritersPage,
  solutionsPublishersPage,
  solutionsSmallBusinessPage,
  solutionsAgenciesPage,
  solutionsDevelopersPage,
  openSourcePage,
  aboutPage,
  deployPage,
];

const BY_PATH = new Map<string, PageCopy>(allPageCopy.map((entry) => [entry.path, entry]));

export function pageCopyFor(path: string): PageCopy | undefined {
  return BY_PATH.get(path);
}
