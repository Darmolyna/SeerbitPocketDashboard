const credentials = {
    primaryPocket: {
        email: process.env.PRIMARY_POCKET_EMAIL || "test@seerbit.com",
        password: process.env.PRIMARY_POCKET_PASSWORD || "Test@2233",
        // Google Authenticator secret (base32) shown when 2FA was set up for
        // this account - NOT the rotating 6-digit code.
        totpSecret: process.env.PRIMARY_POCKET_TOTP || "",
    },
    subPocket: {
        email: process.env.SUB_POCKET_EMAIL || "ayomide.afolabi@seerbit.com",
        password: process.env.SUB_POCKET_PASSWORD || "Password@@1",
        // Google Authenticator secret (base32) shown when 2FA was set up for
        // this account - NOT the rotating 6-digit code.
        totpSecret: process.env.SUB_POCKET_TOTP || "",
    },
};

export default credentials;
