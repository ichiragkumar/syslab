import { PLAYBOOKS, type CaseStudy, type PlaybookLibrary } from "../playbooks";
import { frontierAiCases } from "./01-frontier-ai";
import { commerceMarketplaceCases } from "./02-commerce-marketplaces";
import { databaseStorageCases } from "./03-databases-storage";
import { cachingEdgeCases } from "./04-caching-edge";
import { paymentsFintechCases } from "./05-payments-fintech";
import { messagingStreamingCases } from "./06-messaging-streaming";
import { searchFeedsCases } from "./07-search-feeds";
import { reliabilityInfraCases } from "./08-reliability-infra";

export { PLAYBOOKS } from "../playbooks";
export type {
  CaseDomain,
  CaseStudy,
  Playbook,
  PlaybookLibrary,
  Region,
} from "../playbooks";

export const CASE_STUDIES: CaseStudy[] = [
  ...frontierAiCases,
  ...commerceMarketplaceCases,
  ...databaseStorageCases,
  ...cachingEdgeCases,
  ...paymentsFintechCases,
  ...messagingStreamingCases,
  ...searchFeedsCases,
  ...reliabilityInfraCases,
];

export const PLAYBOOK_LIBRARY: PlaybookLibrary = {
  playbooks: PLAYBOOKS,
  cases: CASE_STUDIES,
};
