import {
    AUTH_ERROR_PATTERN,
    recordAuthFailure,
} from "./authRecovery";

// The dashboard returns this error (usually as a toast/banner) when the
// session token is missing or expired:
//
//   Authentication required. Please include either 'Authorization: Bearer
//   <token>' header for dashboard access or 'Public-Key: <api-key>' header for
//   API access.
//
// An export that displays this message has not actually succeeded. It must fail
// the test even if a file from an earlier run is still present in
// cypress/downloads.

/**
 * Fail the current test when the page is showing the app's authentication
 * error. Safe to call with a jQuery body from a `cy.get("body").then(...)`.
 *
 * Recording the failure here as well as throwing means the recovery layer can
 * force a fresh login (and allow a safe scenario retry) even when the error
 * was only visible in the DOM, not on a network response.
 *
 * @param {JQuery<HTMLElement>} $body
 */
export function assertNoAuthenticationError($body) {
    if (!$body || !$body.length) {
        return;
    }

    const text = $body.text();

    if (!AUTH_ERROR_PATTERN.test(text)) {
        return;
    }

    const matchIndex = text.search(AUTH_ERROR_PATTERN);
    const start = Math.max(0, matchIndex - 80);
    const snippet = text
        .slice(start, start + 320)
        .replace(/\s+/g, " ")
        .trim();

    recordAuthFailure({
        source: "page",
        message: snippet,
    });

    throw new Error(
        "The application reported an authentication error, so the export " +
        `cannot be treated as successful. Page said: "${snippet}"`
    );
}
