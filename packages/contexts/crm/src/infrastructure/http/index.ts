// ---------------------------------------------------------------------------
// CRM Cloud Functions — Barrel Export
// ---------------------------------------------------------------------------

// Contacts - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreateContact etc.
export {
  createContact as crmCreateContact,
  updateContact as crmUpdateContact,
  deleteContact as crmDeleteContact,
  listContacts as crmListContacts,
  getContact as crmGetContact,
} from './contact';

// OLD contactFunctions.ts is kept in repo but not exported (deprecated)

// Companies - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreateCompany etc.
export {
  createCompany as crmCreateCompany,
  updateCompany as crmUpdateCompany,
  deleteCompany as crmDeleteCompany,
  listCompanies as crmListCompanies,
  getCompany as crmGetCompany,
} from './company';

// OLD companyFunctions.ts is kept in repo but not exported (deprecated)

// Deals - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreateDeal etc.
export {
  createDeal as crmCreateDeal,
  updateDeal as crmUpdateDeal,
  moveDealStage as crmMoveDealStage,
  listDeals as crmListDeals,
  getDeal as crmGetDeal,
  listDealsByStage as crmListDealsByStage,
} from './deal';

// OLD dealFunctions.ts is kept in repo but not exported (deprecated)

// Products - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreateProduct etc.
export {
  createProduct as crmCreateProduct,
  updateProduct as crmUpdateProduct,
  listProducts as crmListProducts,
} from './product';

// OLD productFunctions.ts is kept in repo but not exported (deprecated)

// Quotes - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreateQuote etc.
// Note: getQuoteByToken is PUBLIC endpoint (no auth required)
export {
  createQuote as crmCreateQuote,
  updateQuote as crmUpdateQuote,
  sendQuote as crmSendQuote,
  listQuotes as crmListQuotes,
  getQuote as crmGetQuote,
  getQuoteByToken as crmGetQuoteByToken,
  duplicateQuote as crmDuplicateQuote,
  reassignQuote as crmReassignQuote,
  listQuoteViews as crmListQuoteViews,
} from './quote';

// OLD quoteFunctions.ts is kept in repo but not exported (deprecated)

// Activities - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreateActivity etc.
export {
  createActivity as crmCreateActivity,
  listActivities as crmListActivities,
} from './activity';

// OLD activityFunctions.ts is kept in repo but not exported (deprecated)

// Pipelines - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmCreatePipeline etc.
export {
  createPipeline as crmCreatePipeline,
  updatePipeline as crmUpdatePipeline,
  getPipeline as crmGetPipeline,
  listPipelines as crmListPipelines,
} from './pipeline';

// OLD pipelineFunctions.ts is kept in repo but not exported (deprecated)

// Dashboard - REFACTORED (using new architecture with HttpAdapter, DI, and CQRS)
// Aliased for backward compatibility - frontend can still use crmGetDashboard
export {
  getDashboard as crmGetDashboard,
} from './dashboard';

// OLD dashboardFunctions.ts is kept in repo but not exported (deprecated)

// Leads - NEW (Lead aggregate with full lifecycle management)
export {
  createLead as crmCreateLead,
  updateLead as crmUpdateLead,
  qualifyLead as crmQualifyLead,
  rejectLead as crmRejectLead,
  convertLead as crmConvertLead,
  listLeads as crmListLeads,
  getLead as crmGetLead,
} from './lead';

// Import Pipeline — Stream C (HubSpot, Conpeek, SMSAPI)
export {
  importFromHubSpot as crmImportFromHubSpot,
  importFromConpeek as crmImportFromConpeek,
  importFromSmsApi as crmImportFromSmsApi,
  getImportStatus as crmGetImportStatus,
  listImportLogs as crmListImportLogs,
} from './import';

// Analytics
export { getSalesAnalytics as crmGetSalesAnalytics } from './analytics/getSalesAnalytics';

// Cross-context bridge — Firestore trigger for Communication events
export { onCommunicationEvent as crmOnCommunicationEvent } from './onCommunicationEvent';
