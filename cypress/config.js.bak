on("task", {
    // Generate the current Google Authenticator (TOTP) code for the Pocket
    // login 2FA step. The secret comes from GitHub Actions secrets or .env.
    generateTotp: (secret) => {
      const totpSecret = secret || process.env.PRIMARY_POCKET_TOTP || process.env.SUB_POCKET_TOTP;
      if (!totpSecret) {
        throw new Error(
          "generateTotp requires a base32 TOTP secret. Set PRIMARY_POCKET_TOTP or SUB_POCKET_TOTP " +
          "as environment variables or GitHub Secrets."
        );
      }
      return generateSync({
        secret: String(totpSecret).replace(/\s+/g, "").toUpperCase(),
        guardrails: totpGuardrails,
      });
    },