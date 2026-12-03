import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";

import SubPocketDisbursementPage from "./transactions-disbursement-subpocketPage";
import LoginPage from "../login/loginPage";
import credentials from "../../support/credentials";
import testData, { resolveTestData } from "../../support/testData";


Given("I am logged into the Sub Pocket Dashboard", () => {
    cy.viewport(1800, 1000);
    const url = Cypress.expose('baseUrl');

    cy.visit(url);

    LoginPage.enterEmail(credentials.subPocket.email);
    LoginPage.enterPassword(credentials.subPocket.password);
    LoginPage.clickSignIn();
    LoginPage.completeOtpVerification();
    cy.contains(testData.businessName, { timeout: 60000 }).should("be.visible");
}
);

Then("I navigate to the Disbursement Transactions page", () => {
    SubPocketDisbursementPage.clickTransactionMenu();
    SubPocketDisbursementPage.ensureDisbursementTabActive();
});


Then("I should see the Sub Pocket Disbursement Transactions page", () => {
    SubPocketDisbursementPage.validateDisbursementPage();
});


Then("the disbursement transactions table should display the correct columns and rows", () => {
    SubPocketDisbursementPage.validateTransactionTable();
});


When("I search using an existing disbursement reference", () => {
    SubPocketDisbursementPage.captureFirstPaymentReference();
});


When("I search using a payment reference {string}", (reference) => {
    SubPocketDisbursementPage.searchPaymentReference(
        resolveTestData(reference)
    );
});


Then(
    "I should see disbursement matching payment reference {string}",
    (reference) => {
        SubPocketDisbursementPage.validateSearchByPaymentReference(
            resolveTestData(reference)
        );
    }
);


Then("only disbursement transactions matching the reference should be displayed", () => {
    cy.get("@disbursementSearchTerm").then((reference) => {
        SubPocketDisbursementPage.validateExistingPaymentReferenceResults(reference);
    });
});


When("I search using a non-existent disbursement reference {string}", (reference) => {
    SubPocketDisbursementPage.searchPaymentReference(
        resolveTestData(reference)
    );
});


Then("no disbursement transactions should be displayed", () => {
    SubPocketDisbursementPage.validateNoTransactionsMessage();
});


When("I filter disbursement transactions using {string} date range",
    (dateRange) => {

        SubPocketDisbursementPage.clickFilter();

        if (dateRange === "No Filter") {
            return;
        }

        if (dateRange === "Future Date") {

            SubPocketDisbursementPage.selectDateRange(dateRange);
            SubPocketDisbursementPage.handleFutureDateRange();

            return;
        }

        if (dateRange !== "Empty Result") {

            SubPocketDisbursementPage.selectDateRange(dateRange);
            SubPocketDisbursementPage.clickApplyFilter();

        }

    }
);


Then(
    "only disbursement transactions within the selected {string} range should be displayed",
    (dateRange) => {

        SubPocketDisbursementPage.validateAllTransactionPages(dateRange);

    }
);


Then("I should be able to copy the payment reference", () => {

    SubPocketDisbursementPage.copyPaymentReferenceIfAvailable();

});


When("I export disbursement transactions", () => {

    SubPocketDisbursementPage.clickExport();

});


Then("the disbursement transactions export should start successfully", () => {

    SubPocketDisbursementPage.validateExportStarted();

});


Then("each disbursement transaction should display valid beneficiary, amount, status, balance and date information", () => {

    SubPocketDisbursementPage.validateTransactionRowInfo();

});


Then("the disbursement transactions table should display valid pagination controls", () => {

    SubPocketDisbursementPage.validatePaginationControls();

})
