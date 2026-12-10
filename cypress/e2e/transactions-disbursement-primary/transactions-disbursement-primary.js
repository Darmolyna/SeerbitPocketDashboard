import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";

import PrimaryPocketDisbursementPage from "./transactions-disbursement-primaryPage";
import PrimaryPocketFundingPage from "../transactions-funding-primary/transactions-funding-primaryPage";
import LoginPage from "../login/loginPage";
import credentials from "../../support/credentials";
import testData, { resolveTestData } from "../../support/testData";


Given("I am logged into the Primary Pocket Dashboard", () => {
    cy.loginToPocket("primary");
});
Then("I navigate to the Disbursement Transactions page", () => {
    PrimaryPocketDisbursementPage.clickDisbursementMenu()
});


Then("I should see the Disbursement Transactions page", () => {

    PrimaryPocketDisbursementPage.validateFundingPage();

});


When("I search using a Pocket ID {string}", (pocketId) => {

    PrimaryPocketDisbursementPage.searchPocketId(resolveTestData(pocketId));

});


// Combined search step: runs every Pocket ID lookup in one scenario so the
// Background login/page load only happens once.
When("I search for each of the following Pocket IDs:", (table) => {
    table.hashes().forEach(({ pocketId, result }) => {
        const resolvedId = resolveTestData(pocketId);

        PrimaryPocketDisbursementPage.searchPocketId(resolvedId);
        PrimaryPocketDisbursementPage.validateSearchResults(result, resolvedId);
    });
});


When("I search using an existing disbursement reference", () => {

    PrimaryPocketDisbursementPage.captureFirstPaymentReference();

});


When("I search using a payment reference {string}", (reference) => {

    PrimaryPocketDisbursementPage.searchPaymentReference(
        resolveTestData(reference)
    );

});


Then(
    "I should see disbursement matching payment reference {string}",
    (reference) => {

        PrimaryPocketDisbursementPage.validatePaymentReferenceResults(
            resolveTestData(reference)
        );

    }
);


Then("only disbursement transactions matching the reference should be displayed", () => {

    cy.get("@disbursementSearchTerm").then((reference) => {
        PrimaryPocketDisbursementPage.validateExistingPaymentReferenceResults(reference);
    });

});


Then(
    "I should see {string} for Pocket ID {string}",
    (result, pocketId) => {

        PrimaryPocketDisbursementPage.validateSearchResults(
            result,
            resolveTestData(pocketId)
        );

    }
);


When("I filter disbursement transactions using a payment reference", () => {

    PrimaryPocketDisbursementPage.clickFilter();

    //Add filter selections here once date/payment reference modal is available

});


Then("only Disbursement transactions matching the payment reference should be displayed", () => {

    cy.get("table tbody tr")
        .should("have.length.greaterThan", 0);

});


When("I filter disbursement transactions using {string} date range",
    (dateRange) => {

        PrimaryPocketDisbursementPage.clickFilter();


        if (dateRange === "No Filter") {
            return;
        }


        if (dateRange === "Future Date") {

            PrimaryPocketDisbursementPage.selectDateRange(dateRange);
            PrimaryPocketDisbursementPage.handleFutureDateRange();

            return;
        }


        if (dateRange !== "Empty Result") {

            PrimaryPocketDisbursementPage.selectDateRange(dateRange);
            PrimaryPocketDisbursementPage.clickApplyFilter();

        }

    }
);


Then(
    "only Disbursement transactions within the selected {string} range should be displayed",
    (dateRange) => {

        PrimaryPocketDisbursementPage.validateAllTransactionPages(dateRange);

    }
);


Then("I should be able to copy the payment reference", () => {

    PrimaryPocketDisbursementPage.copyPaymentReferenceIfAvailable();

});


When("I export disbursement transactions", () => {

    PrimaryPocketDisbursementPage.clickExport();

});


Then("the disbursement transactions export should start successfully", () => {

    PrimaryPocketDisbursementPage.validateExportStarted();

});