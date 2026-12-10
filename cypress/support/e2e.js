// Cypress support file: loads the shared commands and coordinates session
// recovery between scenarios. Key handling lives in ./authRecovery.js.

// Import commands.js using ES2015 syntax:
import './commands'

import {
  AUTH_ERROR_PATTERN,
  getAccount,
  getFailure,
  getMutationAttempted,
  recordAuthFailure,
  requestReauth,
  resetForTest,
} from "./authRecovery";

// Snapshot of the most recent attempt, kept across tests so a retry can be
// stopped before it re-runs any scenario step. `resetForTest` deliberately
// does not clear this; the retry guard needs to see the previous attempt.
let lastAttempt = {
  mutationAttempted: false,
  failure: null,
};

// Cypress/Mocha decide whether to retry *before* `afterEach` runs, so retries
// cannot be cancelled from `afterEach`. Instead, the guard runs at the start of
// every attempt: when the previous attempt already sent a state-changing
// request, the retry fails immediately, before any step can submit it again.
beforeEach(function () {
  const test = this.currentTest;
  const attempt =
    test && typeof test.currentRetry === "function" ? test.currentRetry() : 0;

  if (attempt > 0 && lastAttempt.mutationAttempted) {
    const cause = lastAttempt.failure
      ? `Authentication failed after a state-changing request was attempted ` +
        `(${lastAttempt.failure.message}).`
      : "The previous attempt made a state-changing request.";

    // Throwing here means the retry performs no login and no transaction; it
    // cannot duplicate a payment, disbursement or export.
    throw new Error(
      `${cause} The scenario was NOT retried automatically because replaying ` +
        "it could duplicate a transaction or other side effect. Check the " +
        "transaction state and re-run the scenario manually if appropriate."
    );
  }

  // `installAuthWatcher()` is deliberately NOT called here. Registering the
  // `**/*` intercept before `cy.session`/`cy.visit` makes Cypress proxy the
  // login navigations' in-flight requests; when the browser aborts one (e.g.
  // an `fx-rates` request during the post-login redirect) the proxy throws
  // `BrowserConnectionClosedError`. `cy.loginToPocket` installs the watcher
  // once the authenticated dashboard has loaded instead.
  resetForTest();
  lastAttempt = { mutationAttempted: false, failure: null };
});

// Recover from an authentication failure, or fail clearly when recovery could
// cause a duplicate side effect.
afterEach(function () {
  const test = this.currentTest;
  const account = getAccount();

  // A thrown auth message is also evidence of an invalid session, even if the
  // network watcher missed the response (e.g. an aliased intercept).
  const errorText = [
    test && test.err && test.err.message,
    test && test.err && test.err.stack,
  ]
    .filter(Boolean)
    .join("\n");

  if (!getFailure() && AUTH_ERROR_PATTERN.test(errorText)) {
    recordAuthFailure({
      source: "thrown-error",
      message: errorText.slice(0, 300),
    });
  }

  const failure = getFailure();

  // Snapshot before deciding what to do, so the retry guard can see it.
  lastAttempt = { mutationAttempted: getMutationAttempted(), failure };

  if (!failure) {
    return;
  }

  cy.log(
    `Authentication failure detected (${failure.source}): ` +
      `${failure.message}`
  );

  // Login-only specs do not establish a Pocket session through
  // `cy.loginToPocket`, so they are not subject to session recovery.
  if (!account) {
    return;
  }

  if (getMutationAttempted()) {
    // The retry guard in `beforeEach` will stop the automatic retry. If the
    // scenario somehow passed, fail it now: an auth error means its work is
    // not trustworthy and treating it as a pass would be a false positive.
    if (test && test.state === "passed") {
      throw new Error(
        "The application reported an authentication failure after a " +
          "state-changing request was attempted. Failing instead of " +
          "reporting a false positive. The scenario will not be retried, to " +
          `avoid duplicate side effects. Auth error: ${failure.message}`
      );
    }

    return;
  }

  // No state-changing request was attempted: safe to retry. Force a fresh
  // login + TOTP on the next attempt via `cy.session`.
  requestReauth(account);

  if (test && test.state === "passed") {
    throw new Error(
      "The application reported an authentication failure even though the " +
        "scenario passed. Failing to avoid a false positive; the scenario " +
        "will be retried after re-authenticating. Auth error: " +
        failure.message
    );
  }
});
