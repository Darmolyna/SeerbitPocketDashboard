// Microsoft Graph based OTP fetcher, run in the Node process via
// `cy.task("fetchLatestOtp", ...)`. This replaces the previous IMAP-based
// implementation (and the older fragile browser flow that visited
// outlook.office.com with cy.origin() blocks).
//
// IMAP basic authentication is disabled at the Microsoft 365 tenant level
// ("Logging in is disabled on this server"), so this helper talks to the
// Microsoft Graph API using modern OAuth2 authentication instead:
//
//   - Token:   OAuth2 "Resource Owner Password Credentials" flow against
//              https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token
//   - Mail:    GET https://graph.microsoft.com/v1.0/me/messages
//
// Environment variables (loaded by dotenv in cypress.config.js; injected from
// GitHub Actions variables in CI; never exposed to the test browser):
//
//   MAIL_USERNAME    mailbox address, e.g. blessing.olaiya@seerbit.com
//   MAIL_PASSWORD    the mailbox password (plain password - no 2FA app password)
//   MAIL_CLIENT_ID   Azure AD application (client) ID of the registered app
//   MAIL_TENANT_ID   Azure AD directory (tenant) ID - required: ROPC only works
//                    against a specific tenant endpoint, not /common
//   MAIL_CLIENT_SECRET  optional - only needed if the app registration is
//                    confidential. For ROPC a public client (no secret) works.
//
// The registered app must have the delegated "Mail.Read" API permission granted
// (admin or self-service consent) so the user can read their own mailbox.
// Poll the mailbox every 2s. Emails usually arrive within a few seconds, so a
// 5s interval just added dead time to every emailed-OTP scenario. Keep this a
// plain constant: cypress.config.js `define` only replaces the TEST_* env
// names, and this module is also evaluated inside the browser bundle where
// `process` does not exist.
const SLEEP_MS = 2000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Map the most common Azure AD error codes to actionable messages. The token
// endpoint returns an `error_codes` array; error[0] is the most specific code.
const TOKEN_ERROR_HINTS = {
    50126: "the username or password is incorrect",
    70016: "the application was not found - check MAIL_CLIENT_ID and MAIL_TENANT_ID",
    7000215: "the client secret is invalid or expired - check MAIL_CLIENT_SECRET",
    65001: "the Mail.Read permission has not been consented - ask an Azure AD admin to grant API permission/consent for the app",
    50053: "the account is locked - sign in to the mailbox in a browser to unlock it",
    50076: "multi-factor authentication is required, which ROPC cannot complete interactively - confirm MFA is truly disabled on the mailbox, or use MAIL_CLIENT_SECRET",
    50079: "the user must complete interactive sign-in once (MFA/terms are pending) - sign in to the mailbox in a browser",
    53003: "access is blocked by a Conditional Access policy - ask the tenant admin to allow this app/flow",
    50034: "the user could not be found in the directory - check MAIL_USERNAME",
    90033: "the app or user is blocked by Security Defaults for this flow - ask the tenant admin",
    900561: "the requested scope is invalid for the client - no code change should be needed, but confirm the Graph M365 app is configured with Mail.Read",
    70011: "the requested scope is invalid - confirm the app only requests Mail.Read",
    70001: "the application or resource was not found in the tenant - check MAIL_TENANT_ID / MAIL_CLIENT_ID",
};

function describeTokenFailure(statusCode, body) {
    const codes = Array.isArray(body.error_codes) ? body.error_codes : [];
    const primary = codes[0];
    const hint = primary ? TOKEN_ERROR_HINTS[primary] : null;

    const summary = hint
        ? hint
        : body.error_description
            ? String(body.error_description).split(".")[0]
            : "unknown reason";

    const parts = [`Microsoft login failed (HTTP ${statusCode}): ${summary}.`];
    if (primary) {
        parts.push(`Azure AD error code: ${primary}.`);
    }
    return parts.join(" ");
}

// Exchange mailbox credentials for a Graph access token. Supports two flows:
//   - delegated ROPC when MAIL_USERNAME + MAIL_PASSWORD are set
//   - application/client-credentials when MAIL_CLIENT_SECRET is set and no
//     password is provided (requires the application Mail.Read permission)
// Node 18+ has a global fetch, so no MSAL/axios dependency is needed.
async function acquireAccessToken() {
    const username = process.env.MAIL_USERNAME;
    const password = process.env.MAIL_PASSWORD;
    const clientId = process.env.MAIL_CLIENT_ID;
    const tenantId = process.env.MAIL_TENANT_ID || "common";
    const clientSecret = process.env.MAIL_CLIENT_SECRET;

    if (!clientId) {
        throw new Error(
            "MAIL_CLIENT_ID environment variable is required to fetch the OTP via Microsoft Graph. " +
            "Register an app in Entra/Azure AD (App registrations), then copy its Application " +
            "(client) ID into .env (or as a GitHub secret)."
        );
    }
    if (!tenantId || tenantId === "common") {
        throw new Error(
            "MAIL_TENANT_ID environment variable is required: the token endpoint must be " +
            "tenant-specific, not /common. Copy the Directory (tenant) ID from the same Azure AD " +
            "app registration into .env (or as a GitHub secret)."
        );
    }
    if (!username) {
        throw new Error(
            "MAIL_USERNAME environment variable is required: set it to the mailbox that receives " +
            "the OTP (for example blessing.olaiya@seerbit.com)."
        );
    }

    const params = new URLSearchParams();
    params.append("client_id", clientId);

    if (password) {
        params.append("grant_type", "password");
        params.append("username", username);
        params.append("password", password);
        params.append("scope", "https://graph.microsoft.com/Mail.Read offline_access");
        if (clientSecret) {
            params.append("client_secret", clientSecret);
        }
    } else if (clientSecret) {
        params.append("grant_type", "client_credentials");
        params.append("client_secret", clientSecret);
        params.append("scope", "https://graph.microsoft.com/.default");
    } else {
        throw new Error(
            "No mailbox credentials found. Set MAIL_USERNAME + MAIL_PASSWORD (delegated) or " +
            "MAIL_USERNAME + MAIL_CLIENT_SECRET (application Mail.Read with admin consent) in .env."
        );
    }

    let response;
    try {
        response = await fetch(
            `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`,
            {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: params.toString(),
                signal: AbortSignal.timeout(15000),
            }
        );
    } catch (err) {
        throw new Error(`Could not reach the Microsoft login endpoint: ${err.message}`);
    }

    let body = {};
    try {
        body = await response.json();
    } catch (err) {
        /* non-JSON error body - fall through to the status-based message below */
    }

    if (!response.ok || !body.access_token) {
        throw new Error(describeTokenFailure(response.status, body));
    }

    return body.access_token;
}

// List the most recent messages for the mailbox, newest first. Delegated
// (ROPC) auth reads the signed-in user's mailbox; application auth must target
// the mailbox explicitly via /users/{address}/messages.
async function listMessages(token, sinceISO) {
    const filter = `receivedDateTime ge ${sinceISO}`;
    const username = process.env.MAIL_USERNAME;
    const password = process.env.MAIL_PASSWORD;
    const baseUrl = password
        ? "https://graph.microsoft.com/v1.0/me/messages"
        : `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(username)}/messages`;
    const url =
        baseUrl +
        "?$select=id,subject,from,receivedDateTime,body,hasAttachments" +
        `&$orderby=receivedDateTime desc&$top=25&$filter=${encodeURIComponent(filter)}`;

    const response = await fetch(url, {
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
        signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
        let body = {};
        try {
            body = await response.json();
        } catch (err) {
            /* ignore */
        }
        const detail = body.error && body.error.message ? `: ${body.error.message}` : "";

        // A 403 here almost always means the app registration is missing a
        // consented Mail.Read permission for the flow in use, so spell that out
        // instead of leaving the caller with Graph's generic "Access is denied".
        if (response.status === 403) {
            const usingPassword = Boolean(process.env.MAIL_PASSWORD);
            const hint = usingPassword
                ? "The delegated Mail.Read permission is probably not consented for the app. " +
                  "In Entra/Azure AD -> App registrations -> your app -> API permissions, add " +
                  "Microsoft Graph -> Delegated permissions -> Mail.Read and click 'Grant admin consent'."
                : "The application Mail.Read permission is probably not granted/consented for the app. " +
                  "In Entra/Azure AD -> App registrations -> your app -> API permissions, add " +
                  "Microsoft Graph -> Application permissions -> Mail.Read and click 'Grant admin consent'. " +
                  "(Alternatively set MAIL_PASSWORD to use the delegated ROPC flow.)";
            throw new Error(
                `Graph API returned HTTP 403${detail} - ${hint}`
            );
        }

        throw new Error(`Graph API returned HTTP ${response.status}${detail}`);
    }

    const payload = await response.json();
    return payload.value || [];
}

function messageText(message) {
    const subject = message.subject || "";
    const rawBody = (message.body && message.body.content) || "";
    const textBody = String(rawBody).replace(/<[^>]*>/g, " ");
    return [subject, textBody].filter(Boolean).join(" ");
}

function extractSeerbitOtp(html) {
    if (!html) {
        return null;
    }

    // The Seerbit OTP email renders the code in a dedicated block, e.g.
    //   <p class="x_otp"><span>510279</span></p>
    // Read that block first so we do not accidentally pick up another 6-digit
    // number (amount, account reference, timer, etc.) from the surrounding email.
    const block = html.match(
        /<p[^>]*class="(?:[^"]*\s)?(?:x_)?otp(?:\s[^"]*)?"[^>]*>([\s\S]*?)<\/p>/i
    );

    if (block) {
        const digits = String(block[1])
            .replace(/<[^>]*>/g, " ")
            .match(/(?<!\d)(\d{6})(?!\d)/);

        if (digits) {
            return digits[1];
        }
    }

    return null;
}

function extractOtp(text, term, html = "") {
    // Prefer the explicit Seerbit OTP block when the raw HTML body is available.
    const seerbitOtp = extractSeerbitOtp(html);
    if (seerbitOtp) {
        return seerbitOtp;
    }

    const primaryMatch = text.match(
        /(?:one[\s-]*time\s*(?:passcode|password)|authentication\s*code|otp|passcode|verification\s*code)[^0-9]{0,40}?(?<!\d)(\d{6})(?!\d)/i
    );
    if (primaryMatch) {
        return primaryMatch[1];
    }
    // Fallback: any bare 6-digit token in a message that already matches the
    // sender/subject term (e.g. "Seerbit"). The lookarounds prevent matching
    // part of a longer identifier such as "SBP0017146".
    const bareMatch = text.match(/(?<!\d)\d{6}(?!\d)/);
    return bareMatch ? bareMatch[0] : null;
}

async function fetchLatestOtp({ term = "Seerbit", timeout = 60000 } = {}) {
    const startTime = Date.now();
    const deadline = startTime + timeout;
    // Look back up to 24h so the recency filter below does the real work.
    const since = new Date(startTime - 24 * 60 * 60 * 1000).toISOString();

    // Authenticate up front: config/consent problems surface immediately
    // instead of being masked by a 60s "no OTP email" timeout. The token is
    // valid for ~1h, so it is reused across the polling loop below.
    let accessToken = await acquireAccessToken();
    console.log(`[fetchLatestOtp] Authenticated to Microsoft Graph for ${process.env.MAIL_USERNAME}`);
    let code = null;

    while (Date.now() < deadline && !code) {
        try {
            let messages;
            try {
                messages = await listMessages(accessToken, since);
            } catch (err) {
                if (/HTTP 401/.test(err.message)) {
                    // Expired/revoked token - refresh once and retry this cycle.
                    accessToken = await acquireAccessToken();
                    messages = await listMessages(accessToken, since);
                } else if (/HTTP 403/.test(err.message)) {
                    // Permission problem - retrying cannot help, so fail fast
                    // with the actionable message from listMessages instead of
                    // polling for the full timeout.
                    throw err;
                } else {
                    // Transient Graph failure (throttling, network) - retry next cycle.
                    console.warn(`[fetchLatestOtp] attempt failed: ${err.message}`);
                    await sleep(SLEEP_MS);
                    continue;
                }
            }

            for (const message of messages) {
                const received = message.receivedDateTime
                    ? new Date(message.receivedDateTime).getTime()
                    : null;
                if (received && received < startTime - 60000) {
                    continue; // stale - already existed before this test run started
                }

                const from = message.from && message.from.emailAddress
                    ? message.from.emailAddress.address
                    : "";
                const rawBody = (message.body && message.body.content) || "";
                const text = messageText(message);
                const haystack = `${from} ${message.subject || ""} ${text}`.toLowerCase();

                if (!haystack.includes(term.toLowerCase())) {
                    continue;
                }

                const match = extractOtp(text, term, rawBody);
                if (match) {
                    code = match;
                    break;
                }
            }
        } catch (err) {
            // A 403 is a permanent permission failure (already explained in
            // detail by listMessages) - surface it immediately rather than
            // retrying until the timeout elapses.
            if (/HTTP 403/.test(err.message)) {
                throw err;
            }
            console.warn(`[fetchLatestOtp] attempt failed: ${err.message}`);
        }

        if (!code) {
            // Do not sleep past the deadline, otherwise the task can run longer
            // than the timeout configured on cy.task.
            const remaining = deadline - Date.now();
            if (remaining > 0) {
                await sleep(Math.min(SLEEP_MS, remaining));
            }
        }
    }

    if (!code) {
        throw new Error(
            `No ${term} OTP email was found in the mailbox (${process.env.MAIL_USERNAME}) within ${timeout}ms. ` +
            "The email may not have been sent, or MAIL_USERNAME/MAIL_PASSWORD point at the wrong mailbox."
        );
    }

    return code;
}

module.exports = { fetchLatestOtp, acquireAccessToken, listMessages, extractOtp, extractSeerbitOtp };