// Creates cypress/support/credentials.js, which is gitignored because it is
// where the account credentials are wired into the test suite.
//
// The generated file only references process.env.* values - the actual values
// are injected at bundle time by the `define` block in cypress.config.js, so
// no secrets are written to disk by this script.
//
// CI runs this after checkout (see .github/workflows/main.yml) so the tests
// can import the file even though it is not tracked in git. A local checkout
// already has its own credentials.js, so this script leaves an existing file
// untouched unless --force is passed.
//
// Usage:
//   node scripts/create-credentials.js           # create only if missing
//   node scripts/create-credentials.js --force   # overwrite existing file
const fs = require("fs");
const path = require("path");

const target = path.join(
  __dirname,
  "..",
  "cypress",
  "support",
  "credentials.js"
);

if (fs.existsSync(target) && !process.argv.includes("--force")) {
  console.log(
    `${path.relative(process.cwd(), target)} already exists - leaving it untouched.`
  );
  process.exit(0);
}

const contents = `const credentials = {
    primaryPocket: {
        email: process.env.PRIMARY_POCKET_EMAIL,
        password: process.env.PRIMARY_POCKET_PASSWORD,
        // Google Authenticator secret (base32) shown when 2FA was set up for
        // this account - NOT the rotating 6-digit code.
        totpSecret: process.env.PRIMARY_POCKET_TOTP || "",
    },
    subPocket: {
        email: process.env.SUB_POCKET_EMAIL,
        password: process.env.SUB_POCKET_PASSWORD,
        // Google Authenticator secret (base32) shown when 2FA was set up for
        // this account - NOT the rotating 6-digit code.
        totpSecret: process.env.SUB_POCKET_TOTP || "",
    },
};

export default credentials;
`;

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, contents);

console.log(`Wrote ${path.relative(process.cwd(), target)}`);
