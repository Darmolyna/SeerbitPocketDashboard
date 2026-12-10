import { When } from "@badeball/cypress-cucumber-preprocessor";
import MailboxPage from "./mailboxPage";
import LoginPage from "../login/loginPage";

// Google Authenticator (TOTP) step for transaction authorisation (e.g. the
// bank-transfer Authenticator Verification page). The secret resolved during
// login is reused here, so the step works for whichever account logged in
// (primary or sub pocket). The emailed OTP step is further down this file.
When("I enter the authenticator code", () => {
    // `cy.loginToPocket` runs in the support bundle, so its LoginPage instance
    // is a different module instance from this spec bundle. It exposes the
    // logged-in account name instead, which lets us resolve the same TOTP
    // secret here. The secret itself is never exposed or logged.
    const account = Cypress.expose("pocketTotpAccount");
    const secret =
        LoginPage.currentTotpSecret ||
        (account ? LoginPage.resolveTotpSecret(account) : null);

    if (!secret) {
        throw new Error(
            "No authenticator secret is available for this session. Make sure the " +
            "scenario logs in first so the account's TOTP secret can be resolved."
        );
    }

    // Seerbit rejects a TOTP code that was already submitted during login
    // ("Code already used"), so if login and this step fall in the same 30s
    // window, wait for the next one before generating a fresh code.
    const TOTP_PERIOD_MS = 30 * 1000;
    const windowNow = Math.floor(Date.now() / TOTP_PERIOD_MS);
    const lastWindow = Number(Cypress.expose("pocketLastTotpWindow"));
    const waitMs =
        Number.isFinite(lastWindow) && windowNow <= lastWindow
            ? LoginPage._msUntilNextTotpWindow()
            : 0;

    const waitForFreshWindow = () => {
        if (!waitMs) {
            return cy.wrap(null);
        }
        cy.log(
            "Waiting for the next authenticator window so the code is not reused"
        );
        return cy.wait(waitMs);
    };

    return waitForFreshWindow()
        .then(() => cy.task("generateTotp", secret))
        .then((code) => {
            // Record only the window number (never the code itself) so a later
            // confirmation step does not reuse this one.
            Cypress.expose(
                "pocketLastTotpWindow",
                Math.floor(Date.now() / TOTP_PERIOD_MS)
            );

            // Do not log the actual OTP code.
            cy.log("Using authenticator code (value hidden)");
            cy.wrap(code).as("otpFromAuthenticator");

            cy.get('input[inputmode="numeric"][maxlength="1"]', {
                timeout: 30000,
            })
                .should("be.visible")
                .each(($input, index) => {
                    cy.wrap($input).type(code[index]);
                });
        });
});

// Shared across all send-money flows (single, subpocket, bulk):
// reads the latest Seerbit OTP from the mailbox via Microsoft Graph (cy.task
// runs in the Node process, the app page stays on screen the whole time) and types
// the code into the OTP fields.
When("I fetch the OTP from my email", () => {
    // Fetch the OTP immediately, allowing up to 2 minutes for the email to arrive.
    //
    // Use a single-argument .then() on purpose. Cypress runs each step inside a
    // `cy.then()`, and it treats a `.then(onFulfilled, onRejected)` call as a
    // thenable's (resolve, reject) pair: it invokes onFulfilled immediately with
    // `undefined` and never enqueues the callback. That made this step fail with
    // a misleading "0 characters" error before cy.task() finished, while hiding
    // the task's real error. With one callback, a rejected cy.task() surfaces
    // normally and a resolved one passes the OTP through.
    return MailboxPage.fetchLatestOtp("Seerbit", 120000).then((otp) => {
        const code = String(otp ?? "").trim();

        if (!/^\d{6}$/.test(code)) {
            throw new Error(
                `The OTP task did not return a 6-digit code ` +
                `(received ${code.length} character(s); type=${typeof otp}).`
            );
        }

        // Do not log the actual OTP code.
        cy.log("Using OTP from email (value hidden)");
        cy.wrap(code).as("otpFromMailbox");

        cy.get('input[inputmode="numeric"][maxlength="1"]', { timeout: 30000 })
            .should("be.visible")
            .each(($input, index) => {
                cy.wrap($input).type(code[index]);
            });
    });
});