import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import LoginPage from "./loginPage";
import credentials from "../../support/credentials";
import { resolveTestData } from "../../support/testData";

/* NAVIGATION */
Given("I navigate to the login page", () => {
    const url = Cypress.expose('baseUrl');
    cy.viewport(1800, 1000);
    cy.visit(url);

    LoginPage.verifyLoginPageLoaded();
});

/* LOGIN ACTIONS */
When("I enter my email {string}", (email) => {
    LoginPage.enterEmail(email);
});

When("I enter my password {string}", (password) => {
    LoginPage.enterPassword(password);
});

When("I enter the email for the {string} pocket", (account) => {
    LoginPage.enterEmail(credentials[`${account}Pocket`].email);
});

When("I enter the password for the {string} pocket", (account) => {
    LoginPage.enterPassword(credentials[`${account}Pocket`].password);
});

When("I click the Sign In button", () => {
    LoginPage.clickSignIn();
});

When("I enter the login OTP for the {string} pocket", (account) => {
    LoginPage.completeOtpVerification(account);
});

/* LOGIN RESULT VALIDATION */
Then("the system should display {string}", (result) => {
    const expected = resolveTestData(result);

    if (expected === "Blessing Staging") {
        cy.get('span')
            .should('be.visible')
            .and('contain', expected)
    } else {
        cy.contains(expected, { timeout: 60000 }).should('be.visible');
    }
})

/* FORGOT PASSWORD */

When("I click the Forgot Password link", () => {
    LoginPage.clickForgotPassword();
});

Then("I should be redirected to the Forgot Password page", () => {
    LoginPage.verifyForgotPasswordPage();
});

/* PASSWORD VISIBILITY TOOGLE */
When("I click the password visibility icon", () => {
    LoginPage.clickPasswordToggle();
});

When("I click the password visibility icon again", () => {
    LoginPage.clickPasswordToggle();
});

Then("the password should become visible", () => {
    LoginPage.verifyPasswordVisible();
});

Then("the password should become hidden again", () => {
    LoginPage.verifyPasswordHidden();
});