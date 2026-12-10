// Shared authentication state for the current feature file/test.
//
// The Cypress support file is evaluated once per spec (feature file), so this
// module is naturally scoped to one feature file. It coordinates:
//   - detecting an authentication failure from an app/API response or from a
//     visible "Authentication required..." message;
//   - forcing a fresh login on the next `cy.loginToPocket()` call;
//   - preventing an automatic scenario retry when a state-changing request was
//     already attempted, so a retry cannot duplicate a transaction.
//
// It intentionally has no Cypress command dependencies so it can be imported
// by commands, page objects and the support file without cycles.

export const AUTH_ERROR_PATTERN =
    /authentication required|authorization:\s*bearer|public-key:\s*<api-key>/i;

const AUTH_ENDPOINT_PATTERN =
    /\/authenticate\/|\/api\/auth\/|\/verify-mfa|\/login\b|\/logout\b|\/otp\b|\/refresh\b|\/token\b/i;

// Only watch the Pocket backend and the dashboard's own API routes. Static
// assets, Next.js chunks, fonts and images cannot report an expired session
// and are ignored to keep the watcher cheap and non-invasive.
const API_LIKE_PATTERN =
    /pocket\.seerbitapi\.com|\/api\/|\/pocket\/|\/winner\/|\/transaction\//i;

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const state = {
    account: null,
    failure: null,
    mutationAttempted: false,
    // Persisted across tests on purpose: a failure in one scenario must force
    // the next scenario (or the retry of this one) to perform a fresh login.
    forceReauth: new Set(),
};

/** Reset per-test state. Deliberately keeps `forceReauth`. */
export function resetForTest() {
    state.account = null;
    state.failure = null;
    state.mutationAttempted = false;
}

/** Record which account the current test is authenticated as. */
export function startAuthenticatedSession(account) {
    state.account = account;
}

export function getAccount() {
    return state.account;
}

export function getFailure() {
    return state.failure;
}

export function getMutationAttempted() {
    return state.mutationAttempted;
}

/**
 * Record an authentication failure. Marks the account for a forced re-login
 * and remembers whether a mutating request was already attempted before the
 * failure (used to decide whether a retry is safe).
 */
export function recordAuthFailure(details = {}) {
    if (!state.failure) {
        state.failure = { ...details, at: Date.now() };
    }

    if (state.account) {
        state.forceReauth.add(state.account);
    }
}

/**
 * Track state-changing requests. Only requests attempted *before* a known auth
 * failure count: anything sent after the session failed would itself have been
 * rejected.
 */
function recordMutation() {
    if (!state.failure) {
        state.mutationAttempted = true;
    }
}

export function requestReauth(account) {
    if (account) {
        state.forceReauth.add(account);
    }
}

export function needsReauth(account) {
    return state.forceReauth.has(account);
}

export function clearReauth(account) {
    state.forceReauth.delete(account);
}

function asText(body) {
    if (typeof body === "string") {
        return body;
    }

    // Binary downloads (xlsx/pdf/zip) must never be stringified/inspected.
    if (body && typeof body === "object") {
        if (ArrayBuffer.isView(body) || body instanceof ArrayBuffer) {
            return "";
        }
        try {
            return JSON.stringify(body);
        } catch {
            return "";
        }
    }

    return "";
}

function headerValue(headers, name) {
    if (!headers || typeof headers !== "object") {
        return undefined;
    }
    const wanted = name.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
        if (key.toLowerCase() === wanted) {
            return value;
        }
    }
    return undefined;
}

/**
 * Install a pass-through response watcher for the current test. It never
 * modifies requests or responses; it only records explicit authentication
 * failures. Called by `cy.loginToPocket` after the authenticated dashboard has
 * loaded, so the intercept never covers the session setup navigations.
 */
export function installAuthWatcher() {
    cy.intercept("**/*", (req) => {
        const url = String(req.url || "");
        const isAuthEndpoint = AUTH_ENDPOINT_PATTERN.test(url);

        if (!API_LIKE_PATTERN.test(url)) {
            req.continue();
            return;
        }

        const isMutation =
            MUTATING_METHODS.has(String(req.method || "").toUpperCase());

        // Login/OTP/MFA requests are expected to be POSTs and must never be
        // mistaken for application side effects or session failures.
        if (isMutation && !isAuthEndpoint) {
            recordMutation();
        }

        req.continue((res) => {
            if (isAuthEndpoint) {
                return;
            }

            const contentType = String(
                headerValue(res.headers, "content-type") || ""
            );

            if (
                /spreadsheet|excel|octet-stream|pdf|zip|csv|image\//i.test(
                    contentType
                )
            ) {
                return;
            }

            const status = res.statusCode;
            const bodyText = asText(res.body);
            const hasAuthMessage = /authentication required/i.test(bodyText);
            const missingPublicKey = /public-key header is required/i.test(
                bodyText
            );
            const hasBearer = Boolean(
                headerValue(req.headers, "authorization")
            );

            if (
                hasAuthMessage ||
                (status === 401 && hasBearer && !missingPublicKey)
            ) {
                recordAuthFailure({
                    source: "network",
                    method: req.method,
                    url,
                    status,
                    message: hasAuthMessage
                        ? "Authentication required (API response)"
                        : `HTTP ${status} for an authenticated request`,
                });
            }
        });
    });
}
