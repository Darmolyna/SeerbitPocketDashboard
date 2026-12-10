// Pure helpers for reading and validating the token the Pocket dashboard
// persists in localStorage. No Cypress commands, so these can be unit-tested
// directly in Node.
//
// Storage shape (observed on staging):
//   persist:seerbit-management-root = JSON string of redux-persist slices,
//   where `auth` is itself a JSON string:
//     auth.user.payload.bearerToken -> JWT (authoritative `exp`)
//     auth.user.payload.expiryTime  -> longer-lived session timestamp
//     auth.user.payload.email       -> account email
//     auth.isAuthenticated          -> boolean

const AUTH_STORAGE_KEY = "persist:seerbit-management-root";

// Re-authenticate slightly before the token actually expires so a scenario
// does not start with a token that expires while it is running.
const EXPIRY_SKEW_MS = 30 * 1000;

const parseJson = (value) => {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value !== "string") {
        return value;
    }
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
};

const decodeBase64 = (value) => {
    // Base64url without padding: restore the standard alphabet and padding
    // before handing it to atob.
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
        normalized.length + ((4 - (normalized.length % 4)) % 4),
        "="
    );

    if (typeof atob === "function") {
        return atob(padded);
    }

    const buffer =
        (typeof Cypress !== "undefined" && Cypress.Buffer) ||
        (typeof Buffer !== "undefined" && Buffer);

    return buffer.from(padded, "base64").toString("utf8");
};

const decodeJwtExpiry = (token) => {
    try {
        const payloadPart = String(token).split(".")[1];
        if (!payloadPart) {
            return null;
        }
        const payload = JSON.parse(decodeBase64(payloadPart));
        return typeof payload.exp === "number" ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};

/**
 * Find the persisted Pocket session in a `cy.getAllLocalStorage()`-style
 * object (`{ origin: { key: value } }`). Scans every origin because validation
 * runs on a blank page after a session restore.
 */
const readPersistedSession = (storage) => {
    if (!storage) {
        return null;
    }

    for (const entries of Object.values(storage)) {
        if (!entries || !entries[AUTH_STORAGE_KEY]) {
            continue;
        }

        const root = parseJson(entries[AUTH_STORAGE_KEY]);
        if (!root) {
            continue;
        }

        const auth = parseJson(root.auth);
        if (!auth) {
            continue;
        }

        const payload = auth?.user?.payload || {};

        return {
            isAuthenticated: auth.isAuthenticated === true,
            token: payload.bearerToken || null,
            expiryTime: payload.expiryTime || null,
            email: payload.email || null,
        };
    }

    return null;
};

const sessionExpiryMs = (session) => {
    // The JWT `exp` is absolute and timezone-safe; prefer it. The separate
    // `expiryTime` field outlives the access token and is only a fallback.
    const jwtExpiry = decodeJwtExpiry(session.token);
    if (Number.isFinite(jwtExpiry)) {
        return jwtExpiry;
    }

    const fieldExpiry = Date.parse(session.expiryTime);
    return Number.isFinite(fieldExpiry) ? fieldExpiry : null;
};

/**
 * Throw a clear, actionable error when the cached session cannot be trusted.
 * Returns `{ expiresAt, email }` when it can.
 */
export const assertSessionUsable = (
    storage,
    expectedEmail,
    { now = Date.now(), skewMs = EXPIRY_SKEW_MS } = {}
) => {
    const session = readPersistedSession(storage);

    if (!session || !session.isAuthenticated || !session.token) {
        throw new Error(
            "Cached Pocket session is missing an authenticated bearer token; " +
            "recreating the session with a fresh login."
        );
    }

    const expiresAt = sessionExpiryMs(session);

    if (expiresAt !== null && expiresAt <= now + skewMs) {
        throw new Error(
            `Cached Pocket access token expired at ` +
            `${new Date(expiresAt).toISOString()}; recreating the session ` +
            "with a fresh login."
        );
    }

    if (
        session.email &&
        expectedEmail &&
        session.email.toLowerCase() !== String(expectedEmail).toLowerCase()
    ) {
        throw new Error(
            `Cached Pocket session belongs to "${session.email}", expected ` +
            `"${expectedEmail}"; recreating the session with a fresh login.`
        );
    }

    return { expiresAt, email: session.email };
};
