// Shared Cypress commands.
//
// `cy.loginToPocket(account)` creates one cached session per account/feature
// file (see cypress/support/authRecovery.js for the recovery hooks). Account
// credentials come from cypress/support/credentials.js.


import LoginPage from "../e2e/login/loginPage";
import credentials from "./credentials";
import testData from "./testData";
import { assertNoAuthenticationError } from "./authenticationErrors";
import {
    clearReauth,
    installAuthWatcher,
    needsReauth,
    startAuthenticatedSession,
} from "./authRecovery";
import { assertSessionUsable } from "./sessionToken";

// Map the account names used in feature files to the entries in
// cypress/support/credentials.js. This is the only place account names are
// resolved, so an unknown/typo'd account fails instead of silently using the
// primary credentials.
const ACCOUNTS = {
    primary: { credentialKey: "primaryPocket" },
    sub: { credentialKey: "subPocket" },
};

// The app serves its authenticated dashboard at /dashboard; the root URL is
// always the login screen, even for an authenticated session.
const dashboardUrl = () =>
    `${String(Cypress.expose("baseUrl")).replace(/\/+$/, "")}/dashboard`;

// The token/expiry helpers live in sessionToken.js so they can be unit-tested
// without booting Cypress. See that module for the persisted auth shape.

// Read the logged-in account's email from the app's persisted auth state.
//
// The exact storage key varies between app builds (this is the Next.js
// rewrite) and the persisted value is not guaranteed to be flushed at the
// instant validate() runs, so scan every redux-persist slice instead of
// hard-coding "persist:seerbit-management-root". Returns null when no auth
// state is readable; callers must treat null as "unknown", never as "wrong
// account".
const loggedInEmail = () =>
    cy.window().then((win) => {
        const readEmail = (storage) => {
            if (!storage) return null;
            try {
                for (let i = 0; i < storage.length; i++) {
                    const key = storage.key(i);
                    if (!key || !key.startsWith("persist:")) continue;
                    try {
                        const slice = JSON.parse(storage.getItem(key));
                        if (!slice || !slice.auth) continue;
                        const auth =
                            typeof slice.auth === "string"
                                ? JSON.parse(slice.auth)
                                : slice.auth;
                        const email = auth?.user?.payload?.email;
                        if (email) return email;
                    } catch {
                        // Ignore slices that are not JSON.
                    }
                }
            } catch {
                // Ignore storage access errors.
            }
            return null;
        };

        return readEmail(win.localStorage) || readEmail(win.sessionStorage);
    });

// Guard used by both validate() and the post-restore step: a session should
// belong to the account that was requested. The two pockets share the same
// business, so the business name alone cannot tell them apart; the persisted
// email can, when the app exposes it.
const assertLoggedInAs = (entry) =>
    loggedInEmail().then((email) => {
        if (email) {
            expect(email.toLowerCase()).to.eq(entry.email.toLowerCase());
        }
    });

// Keep one session definition per account for the lifetime of the current
// spec file. Cypress requires that a given session id is always created with
// the same `setup` function, so reusing the same definition object (rather than
// building a new one on every `cy.loginToPocket` call) is required for the
// cached session to be restorable. A module-level map is used because the
// Cypress support file is evaluated once per feature file.
const sessionDefinitions = new Map();

/**
 * Retrieve the session definition for the given account, creating it once per
 * feature file.
 * @param {string} account - The account name (e.g., "primary", "sub")
 * @param {object} entry - The credential entry for the account
 * @returns {object} The session definition { id, setup, validate }
 */
const getSessionDefinition = (account, entry) => {
    if (sessionDefinitions.has(account)) {
        return sessionDefinitions.get(account);
    }

    const definition = {
        id: `pocket-session-${account}`,
        setup: () => {
            // Running setup satisfies a forced re-login. Clear the flag before
            // validating so the fresh session is not immediately rejected.
            clearReauth(account);

            // The visit must live inside the session setup: `cy.session()`
            // starts `setup` on a blank page. The long timeout covers the
            // slower first response seen on CI runners; Cypress still retries
            // transient network failures automatically.
            cy.visit(Cypress.expose("baseUrl"), {
                timeout: 180000,
                retryOnNetworkFailure: true,
            });

            LoginPage.enterEmail(entry.email);
            LoginPage.enterPassword(entry.password);
            LoginPage.clickSignIn();
            // Pass the account explicitly so the matching TOTP secret is
            // resolved even when the email is not matched from lastEmail.
            LoginPage.completeOtpVerification(account);

            // Wait for the post-login redirect so the first scenario does
            // not start while the app is still settling on the dashboard.
            cy.contains(testData.businessName, { timeout: 60000 })
                .should("be.visible");
        },
        validate: () => {
            // Validate from storage instead of reloading /dashboard: the token
            // and its absolute expiry are in localStorage, so checking them is
            // cheap and does not add a page load to every scenario.
            //
            // IMPORTANT: keep this callback synchronous. An async validate
            // returns a Promise that cy.session waits only 20s for, which
            // deadlocks while the queued Cypress commands are still pending.
            if (needsReauth(account)) {
                throw new Error(
                    `An authentication failure was detected for "${account}"; ` +
                    "recreating the session with a fresh login."
                );
            }

            cy.getAllLocalStorage({ log: false }).then((storage) => {
                const { expiresAt } = assertSessionUsable(storage, entry.email);

                if (expiresAt !== null) {
                    cy.log(
                        `Cached Pocket session is valid until ` +
                        `${new Date(expiresAt).toISOString()}.`
                    );
                }
            });
        },
    };

    sessionDefinitions.set(account, definition);

    return definition;
};

// Log in once per feature file and reuse that authenticated session for every
// scenario in the same file. Cypress' default `cacheAcrossSpecs: false` keeps
// the cached session for the lifetime of the current spec, so:
//   - the first scenario creates the session (one TOTP prompt),
//   - later scenarios in the same feature restore it instead of logging in,
//   - the next feature file starts with an empty session cache and logs in again.
//
// This deliberately trades the old "one login for the whole run" behaviour for
// per-feature isolation: each feature file is guaranteed to run against a newly
// issued token, while still avoiding a login before every scenario.
//
// `validate` runs after every restore. It reads the cached bearer token from
// storage and checks its JWT expiry (plus an account match) without reloading
// the dashboard. If the session is expired, missing or marked for re-auth,
// Cypress discards it and runs `setup` again, so a stale token can never leak
// into the next scenario. Network 401s during a scenario are handled by the
// recovery hook in cypress/support/e2e.js.
Cypress.Commands.add("loginToPocket", (account) => {
    // Fail fast instead of defaulting to the primary account: a missing or
    // misspelled account would otherwise run the whole scenario against the
    // wrong pocket and possibly pass on the wrong data.
    if (!Object.prototype.hasOwnProperty.call(ACCOUNTS, account)) {
        throw new Error(
            `Unknown pocket account "${account}". Expected one of: ` +
            Object.keys(ACCOUNTS).join(", ")
        );
    }

    const { credentialKey } = ACCOUNTS[account];
    const entry = credentials[credentialKey];
    if (!entry) {
        throw new Error(
            `No credentials found for pocket account "${account}" ` +
            `(credentials.${credentialKey}).`
        );
    }

    cy.viewport(1800, 1000);

    // Record the account for this test so an auth failure can force a fresh
    // login for the right pocket and decide whether a retry is safe.
    startAuthenticatedSession(account);

    // A cached/restored session skips the login setup, so make sure the TOTP
    // secret for this account is still available to later Authenticator
    // prompts (e.g. transaction authorisation) even when no fresh code was
    // generated during this test.
    LoginPage.currentTotpSecret = entry.totpSecret;

    // Cypress evaluates the support file and each spec file in separate
    // bundles, so this module is instantiated twice: the secret above is only
    // visible to the support-bundle instance, while the Authenticator steps
    // run in the spec bundle. Expose the (non-sensitive) account name so
    // those steps can resolve the same account's TOTP secret themselves.
    Cypress.expose("pocketTotpAccount", account);

    const definition = getSessionDefinition(account, entry);

    cy.session(
        // The account is part of the id, so "primary" and "sub" can never
        // share a cached session. With `cacheAcrossSpecs` left at its default
        // (false), Cypress scopes this cache to the current feature file.
        definition.id,
        definition.setup,
        {
            cacheAcrossSpecs: false,
            validate: definition.validate,
        }
    ).then((status) => {
        // 'created' on the first scenario of a feature file, 'restored' for the
        // rest, and 'recreated' when a cached session failed validation. Logging
        // this makes a per-feature login easy to confirm in the Cypress output.
        cy.log(`Authenticated session for "${account}": ${status}`);
    });

    // cy.session restores the saved state and then clears the page to
    // about:blank. Open the authenticated dashboard so the scenario steps
    // start from the same place the old per-scenario login left them.
    cy.visit(dashboardUrl());

    // Best-effort guard: if a session for the other pocket was restored (or
    // the app switched users) and the persisted email is readable, fail here
    // rather than asserting against the wrong account. The UI check below
    // still proves the page is the authenticated dashboard.
    assertLoggedInAs(entry);
    cy.contains(testData.businessName, { timeout: 60000 })
        .should("be.visible");

    // Catch an auth error rendered on the freshly-loaded dashboard (e.g. the
    // token was accepted by the HTML shell but rejected by the data APIs).
    // This records the failure and lets the recovery hook force a re-login.
    cy.get("body", { log: false })
        .then(($body) => assertNoAuthenticationError($body));

    // Install the pass-through auth watcher only now that login is finished.
    // Registering it before the session setup/navigations lets the proxy
    // intercept requests that the browser aborts while navigating (e.g.
    // `fx-rates` during the post-login redirect), which surfaces as
    // `BrowserConnectionClosedError`. From here on the watcher covers every
    // request the scenario itself makes.
    installAuthWatcher();
});
