// Central place for the staging data used across the suite.
//
// Values can be overridden with environment variables (locally in .env, or as
// GitHub Actions variables in CI) without editing any test or page object.
// The defaults match the existing Seerbit staging environment.
//
// IMPORTANT: each `process.env.NAME` access below must stay a static property
// access. The Cypress esbuild config replaces these at bundle time (see the
// `define` block in cypress.config.js). Dynamic lookups such as
// `process.env[name]` are not replaced and would break in the browser.
const env = {
  TEST_BUSINESS_NAME: process.env.TEST_BUSINESS_NAME,
  TEST_BANK_NAME: process.env.TEST_BANK_NAME,
  TEST_BANK_ACCOUNT_NUMBER: process.env.TEST_BANK_ACCOUNT_NUMBER,
  TEST_OVERLONG_BANK_ACCOUNT_NUMBER:
    process.env.TEST_OVERLONG_BANK_ACCOUNT_NUMBER,

  TEST_PRIMARY_POCKET_ID: process.env.TEST_PRIMARY_POCKET_ID,
  TEST_FUNDED_POCKET_ID: process.env.TEST_FUNDED_POCKET_ID,
  TEST_SECONDARY_POCKET_ID: process.env.TEST_SECONDARY_POCKET_ID,
  TEST_VALIDATION_POCKET_ID: process.env.TEST_VALIDATION_POCKET_ID,
  TEST_USD_POCKET_ID: process.env.TEST_USD_POCKET_ID,
  TEST_XOF_POCKET_ID_1: process.env.TEST_XOF_POCKET_ID_1,
  TEST_XOF_POCKET_ID_2: process.env.TEST_XOF_POCKET_ID_2,
  TEST_GHS_POCKET_ID: process.env.TEST_GHS_POCKET_ID,
  TEST_XOF_POCKET_ID_3: process.env.TEST_XOF_POCKET_ID_3,
  TEST_XAF_POCKET_ID: process.env.TEST_XAF_POCKET_ID,
  TEST_XOF_POCKET_ID_4: process.env.TEST_XOF_POCKET_ID_4,

  TEST_DESTINATION_SUBPOCKET_ID: process.env.TEST_DESTINATION_SUBPOCKET_ID,
  TEST_SEARCHED_SUBPOCKET_ID: process.env.TEST_SEARCHED_SUBPOCKET_ID,
  TEST_INVALID_SUBPOCKET_ID: process.env.TEST_INVALID_SUBPOCKET_ID,

  TEST_INVALID_POCKET_ID: process.env.TEST_INVALID_POCKET_ID,
  TEST_NON_POCKET_SEARCH_TERM: process.env.TEST_NON_POCKET_SEARCH_TERM,
  TEST_INVALID_REFERENCE: process.env.TEST_INVALID_REFERENCE,

  TEST_TRANSFER_AMOUNT: process.env.TEST_TRANSFER_AMOUNT,
  TEST_TRANSFER_NARRATION: process.env.TEST_TRANSFER_NARRATION,
  TEST_BANK_TRANSFER_NARRATION: process.env.TEST_BANK_TRANSFER_NARRATION,
  TEST_INSUFFICIENT_AMOUNT: process.env.TEST_INSUFFICIENT_AMOUNT,

  TEST_SUBPOCKET_FILTER_EMAIL: process.env.TEST_SUBPOCKET_FILTER_EMAIL,
  TEST_FILTER_START_DATE: process.env.TEST_FILTER_START_DATE,
  TEST_FILTER_END_DATE: process.env.TEST_FILTER_END_DATE,
};

const fromEnv = (name, fallback) => {
  const value = env[name];
  return value !== undefined && value !== "" ? value : fallback;
};

export const testData = {
  // Business / beneficiary details
  businessName: fromEnv("TEST_BUSINESS_NAME", "JABARI INC."),
  bankName: fromEnv("TEST_BANK_NAME", "ACCESS BANK"),
  bankAccountNumber: fromEnv("TEST_BANK_ACCOUNT_NUMBER", "0780290893"),
  overlongBankAccountNumber: fromEnv(
    "TEST_OVERLONG_BANK_ACCOUNT_NUMBER",
    "078029089301"
  ),

  // Primary pocket IDs
  primaryPocketId: fromEnv("TEST_PRIMARY_POCKET_ID", "SBP0000829"),// "SBP0017146"),
  fundedPocketId: fromEnv("TEST_FUNDED_POCKET_ID", "SBP0000829"),//"SBP0018808"),
  secondaryPocketId: fromEnv("TEST_SECONDARY_POCKET_ID", "SBP0017144"),
  validationPocketId: fromEnv("TEST_VALIDATION_POCKET_ID", "SBP0000829"),
  usdPocketId: fromEnv("TEST_USD_POCKET_ID", "SBP0013153"),
  xofPocketId1: fromEnv("TEST_XOF_POCKET_ID_1", "SBP0013794"),
  xofPocketId2: fromEnv("TEST_XOF_POCKET_ID_2", "SBP0014320"),
  ghsPocketId: fromEnv("TEST_GHS_POCKET_ID", "SBP0014681"),
  xofPocketId3: fromEnv("TEST_XOF_POCKET_ID_3", "SBP0016070"),
  xafPocketId: fromEnv("TEST_XAF_POCKET_ID", "SBP0016109"),
  xofPocketId4: fromEnv("TEST_XOF_POCKET_ID_4", "SBP0016110"),

  // Sub pocket IDs
  destinationSubPocketId: fromEnv(
    "TEST_DESTINATION_SUBPOCKET_ID",
    "SBP0020694"
  ),
  searchedSubPocketId: fromEnv("TEST_SEARCHED_SUBPOCKET_ID", "SBP0020711"),
  invalidSubPocketId: fromEnv("TEST_INVALID_SUBPOCKET_ID", "SBP9999999"),

  // Invalid input used by negative scenarios
  invalidPocketId: fromEnv("TEST_INVALID_POCKET_ID", "9999999999"),
  nonPocketSearchTerm: fromEnv("TEST_NON_POCKET_SEARCH_TERM", "11223344565"),
  invalidReference: fromEnv("TEST_INVALID_REFERENCE", "9999999999"),

  // Successful transfer values
  transferAmount: fromEnv("TEST_TRANSFER_AMOUNT", "1"),
  transferNarration: fromEnv(
    "TEST_TRANSFER_NARRATION",
    "Automated test transfer"
  ),
  bankTransferNarration: fromEnv(
    "TEST_BANK_TRANSFER_NARRATION",
    "Automated bank transfer"
  ),
  insufficientAmount: fromEnv("TEST_INSUFFICIENT_AMOUNT", "999999"),

  // Sub pocket filter values
  subPocketFilterEmail: fromEnv(
    "TEST_SUBPOCKET_FILTER_EMAIL",
    "ayomide.afolabi@seerbit.com"
  ),
  filterStartDate: fromEnv("TEST_FILTER_START_DATE", "2025-01-01"),
  filterEndDate: fromEnv("TEST_FILTER_END_DATE", "2026-12-31"),
};

// Feature files can use placeholders such as "{{primaryPocketId}}" instead of
// repeating staging IDs and account numbers. Older feature files that still
// contain literal staging values are mapped through this alias table so the
// same environment overrides apply to them as well.
const TOKEN_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

const literalAliases = {
  "JABARI INC.": "businessName",
  "ACCESS BANK": "bankName",
  "0780290893": "bankAccountNumber",
  SBP0017146: "primaryPocketId",
  SBP0018808: "fundedPocketId",
  SBP0017144: "secondaryPocketId",
  SBP0000829: "validationPocketId",
  SBP0020694: "destinationSubPocketId",
  SBP0020711: "searchedSubPocketId",
};

export function resolveTestData(value) {
  if (typeof value !== "string") {
    return value;
  }

  const resolved = value.replace(TOKEN_PATTERN, (_match, key) => {
    if (!(key in testData)) {
      throw new Error(`Unknown test data token: {{${key}}}`);
    }
    return testData[key];
  });

  const alias = literalAliases[resolved];
  return alias ? testData[alias] : resolved;
}

export default testData;
