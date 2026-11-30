// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })


import LoginPage from "../e2e/login/loginPage";
import credentials from "./credentials";

Cypress.Commands.add("loginToPrimaryPocket", () => {
    cy.viewport(1800, 1000);
    cy.visit(Cypress.expose("baseUrl"));

    LoginPage.enterEmail(credentials.primaryPocket.email);
    LoginPage.enterPassword(credentials.primaryPocket.password);
    LoginPage.clickSignIn();
    LoginPage.completeOtpVerification();
});
