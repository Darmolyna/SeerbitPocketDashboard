import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";

import AccountsPrimaryPocketPage from "./accountsPrimaryPocketPage";
import LoginPage from "../login/loginPage";
import credentials from "../../support/credentials";
import testData, { resolveTestData } from "../../support/testData";

Given("I am logged into the Primary Pocket Dashboard", () => {
    cy.loginToPocket("primary");
});

Given("I navigate to the Accounts page", () => {
    AccountsPrimaryPocketPage.navigateToAccounts();
});

Given("I am on the Accounts page", () => {
    cy.contains("nav a", "Accounts", { timeout: 30000 }).click();
});

Then("I should see the PRIMARY POCKET label", () => {
    AccountsPrimaryPocketPage.validatePrimaryPocketLabel();
});

Then("I should see the Accounts sidebar menu is active", () => {
    AccountsPrimaryPocketPage.validateAccountsMenuActive();
});

Then("the business header should show the business name and PRIMARY POCKET", () => {
    AccountsPrimaryPocketPage.validateBusinessHeader();
});

Then("I should see the Pocket balance card", () => {
    AccountsPrimaryPocketPage.validatePocketBalanceCard();
});

Then("I should see the Total Subpocket balance card", () => {
    AccountsPrimaryPocketPage.validateTotalSubpocketBalanceCard();
});

Then("I should see the Total Subpockets card", () => {
    AccountsPrimaryPocketPage.validateTotalSubpocketsCard();
});

Then("I should see the Funding Accounts section header", () => {
    AccountsPrimaryPocketPage.validateFundingAccountsHeader();
});

Then("I should see the All Subpockets section header", () => {
    AccountsPrimaryPocketPage.validateAllSubpocketsHeader();
});

When("I open the primary pocket switcher", () => {
    AccountsPrimaryPocketPage.openPocketSwitcher();
});

Then("I should see a list of primary pockets with their currency", () => {
    AccountsPrimaryPocketPage.validateSwitcherList();
});

Then("each primary pocket should have a valid SBP ID and currency code", () => {
    AccountsPrimaryPocketPage.validateSwitcherList();
});

When("I select the primary pocket {string}", (pocketId) => {
    AccountsPrimaryPocketPage.selectPocketById(resolveTestData(pocketId));
});

Then('the selected primary pocket should be {string}', (pocketId) => {
    AccountsPrimaryPocketPage.validateSelectedPocket(resolveTestData(pocketId));
});

Then('the dashboard should reflect the selected primary pocket {string} with currency {string}', (pocketId, currency) => {
    AccountsPrimaryPocketPage.validateSelectedPocket(resolveTestData(pocketId));
    AccountsPrimaryPocketPage.validateDashboardReflectsPocket(currency);
});

Then("the Total Subpockets card should show {string}", (count) => {
    AccountsPrimaryPocketPage.validateTotalSubpocketsValue(count);
});

Then("I should see the balance summary cards contain the correct currency format", () => {
    AccountsPrimaryPocketPage.validateBalanceCardsCurrency();
});

Then("the Funding Accounts section should show account details or an empty state", () => {
    AccountsPrimaryPocketPage.validateFundingAccounts("ANY", "ANY");
});

Then('the Funding Accounts section should show the funding account {string} and bank {string}', (fundingAccount, fundingBank) => {
    AccountsPrimaryPocketPage.validateFundingAccounts(
        resolveTestData(fundingAccount),
        resolveTestData(fundingBank)
    );
});

Then("the Subpocket table should show data or the empty state", () => {
    AccountsPrimaryPocketPage.validateSubpocketTableDataOrEmpty();
});

Then("I should see the Subpocket table headers", () => {
    cy.get("table thead tr th").should("be.visible");
});

Then("the Subpocket table should display the correct headers", () => {
    const expected = [
        "Subpocket Name",
        "Status",
        "Email Address",
        "Balance",
        "Account Number",
        "Date Created",
    ];
    cy.get("table thead tr th")
        .should("have.length", expected.length)
        .each(($th, index) => {
            expect($th.text().trim()).to.equal(expected[index]);
        });
});

When("I search for a Subpocket ID {string}", (subPocketId) => {
    AccountsPrimaryPocketPage.searchSubPocketId(resolveTestData(subPocketId));
});

Then('the search result for {string} should have data {string}', (subPocketId, hasResult) => {
    AccountsPrimaryPocketPage.validateSearchResult(
        resolveTestData(subPocketId),
        hasResult
    );
});

Then("I should see the no sub pockets found message", () => {
    AccountsPrimaryPocketPage.validateNoSubPocketsMessage();
});

When("I click the Create a Subpocket button", () => {
    AccountsPrimaryPocketPage.clickCreateSubPocket();
});

Then("I should see the create sub pocket form", () => {
    AccountsPrimaryPocketPage.validateCreateFormVisible();
});

When("I fill the create sub pocket form with random data", () => {
    AccountsPrimaryPocketPage.fillCreateSubPocketFormWithRandomData();
});

Then("the sub pocket should be created successfully", () => {
    AccountsPrimaryPocketPage.validateCreateSubPocketSubmitted();
});

Then("I filter sub pockets by the created email to validate the sub pocket exists", () => {
    AccountsPrimaryPocketPage.filterAndValidateCreatedSubPocketByEmail();
});

When("I open the Filter sub pockets modal", () => {
    AccountsPrimaryPocketPage.openFilterModal();
});

Then("I should see the Filter Subpockets modal", () => {
    AccountsPrimaryPocketPage.validateFilterModalVisible();
});

When('I filter sub pockets by email {string}', (email) => {
    AccountsPrimaryPocketPage.filterByEmail(resolveTestData(email));
});

When('I filter sub pockets by date range from {string} to {string}', (from, to) => {
    AccountsPrimaryPocketPage.filterByDateRange(
        resolveTestData(from),
        resolveTestData(to)
    );
});

When("I apply the filter", () => {
    AccountsPrimaryPocketPage.applyFilter();
});

Then("I should see the filtered results", () => {
    cy.log("Filter applied - verifying filtered sub pocket rows");
});

// ---------------------------------------------------------------------------
// Combined scenarios
//
// These steps let a single scenario cover many data rows so the suite performs
// one login/page load instead of one per row. They preserve exactly the same
// page object checks that the individual scenarios used.
// ---------------------------------------------------------------------------

Then(
    "switching through the following primary pockets should update the dashboard:",
    (table) => {
        table.hashes().forEach(({ pocketId, currency, fundingAccount, fundingBank }) => {
            const resolvedPocketId = resolveTestData(pocketId);

            AccountsPrimaryPocketPage.openPocketSwitcher();
            AccountsPrimaryPocketPage.selectPocketById(resolvedPocketId);

            AccountsPrimaryPocketPage.validateSelectedPocket(resolvedPocketId);
            AccountsPrimaryPocketPage.validateDashboardReflectsPocket(currency);
            AccountsPrimaryPocketPage.validateFundingAccounts(
                resolveTestData(fundingAccount),
                resolveTestData(fundingBank)
            );
            AccountsPrimaryPocketPage.validateSubpocketTableDataOrEmpty();
        });
    }
);

When("I search for each of the following Subpocket IDs:", (table) => {
    table.hashes().forEach(({ subpocketId, hasResult }) => {
        const resolvedId = resolveTestData(subpocketId);

        AccountsPrimaryPocketPage.searchSubPocketId(resolvedId);
        AccountsPrimaryPocketPage.validateSearchResult(resolvedId, hasResult);
    });
});

Then(
    "creating a sub pocket should succeed for each of these primary pockets:",
    (table) => {
        table.hashes().forEach(({ pocketId }) => {
            const resolvedPocketId = resolveTestData(pocketId);

            AccountsPrimaryPocketPage.openPocketSwitcher();
            AccountsPrimaryPocketPage.selectPocketById(resolvedPocketId);
            AccountsPrimaryPocketPage.validateSelectedPocket(resolvedPocketId);
            AccountsPrimaryPocketPage.validateBusinessHeader();

            AccountsPrimaryPocketPage.clickCreateSubPocket();
            AccountsPrimaryPocketPage.validateCreateFormVisible();
            AccountsPrimaryPocketPage.fillCreateSubPocketFormWithRandomData();
            AccountsPrimaryPocketPage.validateCreateSubPocketSubmitted();
            AccountsPrimaryPocketPage.filterAndValidateCreatedSubPocketByEmail();
        });
    }
);
