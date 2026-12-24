/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Which tables copy-db.mjs takes to the machine that builds the public pages.
 * Every table is in one of the two lists. A new one stops the copy, and
 * tests/copy-tables.test.ts, until somebody decides where it belongs.
 */

const words = (text) => text.trim().split(/\s+/);

/** Read by public pages or by the reports about them. */
export const PUBLIC = new Set(words(`
  State District Taluk Village Leader ElectionEvent ElectionResult PollingBooth
  InfraProject InfraUpdate BudgetEntry BudgetAllocation RevenueEntry RevenueCollection
  CropPrice WeatherReading RainfallHistory PopulationHistory DemographicProfile DemographicUpdate
  PoliceStation TrafficCollection CrimeStat Scheme GramPanchayat RtiStat RtiTemplate CourtStat
  NewsItem DamReading CanalRelease LocalIndustry SugarFactory SugarFactorySeason
  ServiceGuide CitizenTip LocalAlert GovOffice BusRoute TrainSchedule JJMStatus HousingScheme
  PowerOutage School SchoolResult SoilHealth AgriAdvisory FamousPersonality MarketData
  AIInsight SharedAIInsight AIModuleInsight DistrictHealthScore ResponsibilityItem ContentTranslation
  ScraperLog DataRefresh DataVerification UpdateLog FactCheck FactCheckStatus
  Supporter FeatureRequest DistrictRequest SupportPageConfig SiteAnnouncement AdminSetting
  GovernmentExam DepartmentStaffing
  Tender TenderAuthority TenderCategory TenderCorrigendum TenderAward TenderBidder TenderContract
  TenderDocument TenderRedFlag TenderAISummary TenderEducationContent
  IndiaIndicator IndiaArticle IndiaModuleNews IndiaTimeSeries IndiaStateBreakdown
  IndiaModuleSuggestion IndiaAnalysis
`));

/** Never copied: private details, keys, votes by address, and working notes. */
export const PRIVATE = new Set(words(`
  Contribution Feedback Suggestion FeatureVote IndiaModuleVote TenderSavedByUser
  AdminAPIKey AdminUser AdminAuditLog AdminAuth AdminAlert AdminBotMessage
  AIProviderSettings AIUsageLog Subscription Expense PlatformReport
  ReviewQueue NewsIntelligenceLog NewsActionQueue
  TenderScraperConfig TenderScraperRun IndiaScraperRun
`));

/** Rows to copy where a whole table is not needed. */
export const ONLY = {
  AdminSetting: `key LIKE 'kv:%' AND key !~ '(admin|session|totp|vault|rate:|lock)'`,
  ScraperLog: `"startedAt" > now() - interval '45 days'`,
  DataVerification: `"checkedAt" > now() - interval '31 days'`, // what the pages read
};

/** Columns no public page reads: private ones, and a large part of some tables. */
export const LEAVE_OUT = {
  Supporter: ["email", "phone", "razorpayData", "originalName", "originalMessage", "referenceNumber"],
  SiteAnnouncement: ["updatedBy"],
  IndiaModuleSuggestion: ["submittedBy"],
  UpdateLog: ["details", "oldValue", "newValue"],
  DataVerification: ["notes", "tolerance", "primaryValue", "secondaryValue", "entityType", "entityId", "reviewItemId"],
};

/** The tables to copy, out of the ones in the database. Stops at an unknown one. */
export function tablesToCopy(names) {
  const known = names.filter((t) => t !== "_prisma_migrations");
  const unknown = known.filter((t) => !PUBLIC.has(t) && !PRIVATE.has(t));
  if (unknown.length) throw new Error(`say in copy-tables.mjs whether these are public or private: ${unknown.join(", ")}`);
  return known.filter((t) => PUBLIC.has(t));
}
