import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";

import PrimaryPocketFundingPage from "./transactions-funding-primaryPage";
import LoginPage from "../login/loginPage";
import credentials from "../../support/credentials";
import testData, { resolveTestData } from "../../support/testData";


Given("I am logged into the Primary Pocket Dashboard", () => {
    cy.loginToPocket("primary");
});
Then("I navigate to the Funding Transactions page", () => {
    PrimaryPocketFundingPage.clickTransactionMenu()
});


Then("I should see the Funding Transactions page", () => {

    PrimaryPocketFundingPage.validateFundingPage();

});


When("I search using a Pocket ID {string}", (pocketId) => {

    PrimaryPocketFundingPage.searchPocketId(resolveTestData(pocketId));

});


Then(
    "I should see {string} for Pocket ID {string}",
    (result, pocketId) => {

        PrimaryPocketFundingPage.validateSearchResults(
            result,
            resolveTestData(pocketId)
        );

    }
);


// Combined search step: runs every Pocket ID lookup in one scenario so the
// Background login/page load only happens once.
When("I search for each of the following Pocket IDs:", (table) => {
    table.hashes().forEach(({ pocketId, result }) => {
        const resolvedId = resolveTestData(pocketId);

        PrimaryPocketFundingPage.searchPocketId(resolvedId);
        PrimaryPocketFundingPage.validateSearchResults(result, resolvedId);
    });
});


When("I search using an existing payment reference", () => {

    PrimaryPocketFundingPage.captureFirstPaymentReference();

});


When("I search using a payment reference {string}", (reference) => {

    PrimaryPocketFundingPage.searchPaymentReference(resolveTestData(reference));

});


Then(
    "I should see transactions funding matching payment reference {string}",
    (reference) => {

        PrimaryPocketFundingPage.validateSearchByPaymentReference(
            resolveTestData(reference)
        );

    }
);


Then("only transactions matching the payment reference should be displayed", () => {

    PrimaryPocketFundingPage.validatePaymentReferenceResults();

});


When("I filter transactions using {string} date range",
    (dateRange) => {

        PrimaryPocketFundingPage.clickFilter();


        if (dateRange === "No Filter") {
            return;
        }


        if (dateRange === "Future Date") {

            PrimaryPocketFundingPage.selectDateRange(dateRange);
            PrimaryPocketFundingPage.handleFutureDateRange();

            return;
        }

        if (dateRange !== "Empty Result") {

            PrimaryPocketFundingPage.selectDateRange(dateRange);
            PrimaryPocketFundingPage.clickApplyFilter();

        }

    }
);


Then(
    "only transactions within the selected {string} range should be displayed",
    (dateRange) => {

        PrimaryPocketFundingPage.validateAllTransactionPages(dateRange);

    }
);


Then("I should be able to copy the payment reference", () => {

    PrimaryPocketFundingPage.copyPaymentReferenceIfAvailable();

});


When("I export funding transactions", () => {

    PrimaryPocketFundingPage.clickExport();

});


Then("the transactions export should start successfully", () => {

    PrimaryPocketFundingPage.validateExportStarted();

})
