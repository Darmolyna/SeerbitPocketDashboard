const { defineConfig } = require("cypress");
const createBundler = require("@bahmutov/cypress-esbuild-preprocessor");
const fs = require("fs");
const path = require("path");

// Load the gitignored .env from the config directory explicitly, so the
// plugin child process picks up the MAIL_* variables no matter what its
// working directory is.
require("dotenv").config({ path: path.join(__dirname, ".env") });

const {
  addCucumberPreprocessorPlugin,
} = require("@badeball/cypress-cucumber-preprocessor");

const {
  createEsbuildPlugin,
} = require("@badeball/cypress-cucumber-preprocessor/esbuild");

const { fetchLatestOtp } = require("./cypress/e2e/mailbox/fetchLatestOtp");

const { generateSync, createGuardrails } = require("otplib");

// otplib v13 defaults to a 128-bit minimum secret, but Google Authenticator
// commonly issues 80-bit (16-character base32) secrets, so relax the guardrail
// to accept them.
const totpGuardrails = createGuardrails({ MIN_SECRET_BYTES: 1 });

function xmlDecode(value) {
  return String(value)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function colLetterToIndex(letters) {
  let index = 0;
  for (const char of letters) {
    index = index * 26 + (char.charCodeAt(0) - 64);
  }
  return index;
}

function extractSharedStrings(xml) {
  const strings = [];
  const siPattern = /<si>([\s\S]*?)<\/si>/g;
  let siMatch;
  while ((siMatch = siPattern.exec(xml)) !== null) {
    let text = "";
    const tPattern = /<t(?:[^>]*)>([\s\S]*?)<\/t>/g;
    let tMatch;
    while ((tMatch = tPattern.exec(siMatch[1])) !== null) {
      text += tMatch[1];
    }
    strings.push(xmlDecode(text));
  }
  return strings;
}

function parseWorksheetXml(xml, sharedStrings) {
  const rows = [];
  const rowPattern = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;
  while ((rowMatch = rowPattern.exec(xml)) !== null) {
    const cells = {};
    let maxIndex = 0;
    const cellPattern = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cellMatch;
    while ((cellMatch = cellPattern.exec(rowMatch[1])) !== null) {
      const attrs = cellMatch[1] || "";
      const inner = cellMatch[2] || "";
      const refMatch = /\br="([^"]+)"/.exec(attrs);
      if (!refMatch) continue;
      const index = colLetterToIndex(refMatch[1].replace(/[0-9]/g, ""));
      const typeMatch = /\bt="([^"]+)"/.exec(attrs);
      const type = typeMatch ? typeMatch[1] : null;
      const valueMatch = /<v>([\s\S]*?)<\/v>/.exec(inner);
      let value = "";
      if (type === "s") {
        value = sharedStrings[parseInt(valueMatch ? valueMatch[1] : "-1", 10)] ?? "";
      } else if (type === "inlineStr") {
        let text = "";
        const tPattern = /<t(?:[^>]*)>([\s\S]*?)<\/t>/g;
        let tMatch;
        while ((tMatch = tPattern.exec(inner)) !== null) {
          text += tMatch[1];
        }
        value = xmlDecode(text);
      } else if (valueMatch) {
        value = xmlDecode(valueMatch[1]);
      }
      cells[index] = value;
      maxIndex = Math.max(maxIndex, index);
    }
    const rowValues = [];
    for (let i = 1; i <= maxIndex; i++) {
      rowValues.push(cells[i] ?? "");
    }
    rows.push(rowValues);
  }
  return rows;
}

async function setupNodeEvents(on, config) {
  await addCucumberPreprocessorPlugin(on, config);

  if (!process.env.MAIL_USERNAME || (!process.env.MAIL_PASSWORD && !process.env.MAIL_CLIENT_SECRET)) {
    console.warn(
      "[fetchLatestOtp] MAIL_USERNAME and either MAIL_PASSWORD or MAIL_CLIENT_SECRET not found. " +
      `cwd=${process.cwd()}, .env exists=${fs.existsSync(path.join(__dirname, ".env"))}. ` +
      "If .env was created/edited while Cypress was already running, fully quit and " +
      "restart Cypress so the config (and dotenv) reloads."
    );
  }
  if (!process.env.MAIL_CLIENT_ID) {
    console.warn(
      "[fetchLatestOtp] MAIL_CLIENT_ID not found. It is required to authenticate to " +
      "Microsoft Graph. See .env.example for the setup steps."
    );
  }

  // esbuild's `define` values must always be strings, even when the variable
  // is unset.
  const envDefine = (name) =>
    JSON.stringify(process.env[name] ?? "");

  on(
    "file:preprocessor",
    createBundler({
      plugins: [createEsbuildPlugin(config)],
      define: {
        "process.env.NODE_ENV": '"development"',
        "process.env.PRIMARY_POCKET_EMAIL": envDefine("PRIMARY_POCKET_EMAIL"),
        "process.env.PRIMARY_POCKET_PASSWORD": envDefine("PRIMARY_POCKET_PASSWORD"),
        "process.env.PRIMARY_POCKET_TOTP": envDefine("PRIMARY_POCKET_TOTP"),
        "process.env.SUB_POCKET_EMAIL": envDefine("SUB_POCKET_EMAIL"),
        "process.env.SUB_POCKET_PASSWORD": envDefine("SUB_POCKET_PASSWORD"),
        "process.env.SUB_POCKET_TOTP": envDefine("SUB_POCKET_TOTP"),
        // Test data overrides (see cypress/support/testData.js).
        "process.env.TEST_BUSINESS_NAME": envDefine("TEST_BUSINESS_NAME"),
        "process.env.TEST_BANK_NAME": envDefine("TEST_BANK_NAME"),
        "process.env.TEST_BANK_ACCOUNT_NUMBER": envDefine("TEST_BANK_ACCOUNT_NUMBER"),
        "process.env.TEST_OVERLONG_BANK_ACCOUNT_NUMBER": envDefine("TEST_OVERLONG_BANK_ACCOUNT_NUMBER"),
        "process.env.TEST_PRIMARY_POCKET_ID": envDefine("TEST_PRIMARY_POCKET_ID"),
        "process.env.TEST_FUNDED_POCKET_ID": envDefine("TEST_FUNDED_POCKET_ID"),
        "process.env.TEST_SECONDARY_POCKET_ID": envDefine("TEST_SECONDARY_POCKET_ID"),
        "process.env.TEST_VALIDATION_POCKET_ID": envDefine("TEST_VALIDATION_POCKET_ID"),
        "process.env.TEST_USD_POCKET_ID": envDefine("TEST_USD_POCKET_ID"),
        "process.env.TEST_XOF_POCKET_ID_1": envDefine("TEST_XOF_POCKET_ID_1"),
        "process.env.TEST_XOF_POCKET_ID_2": envDefine("TEST_XOF_POCKET_ID_2"),
        "process.env.TEST_GHS_POCKET_ID": envDefine("TEST_GHS_POCKET_ID"),
        "process.env.TEST_XOF_POCKET_ID_3": envDefine("TEST_XOF_POCKET_ID_3"),
        "process.env.TEST_XAF_POCKET_ID": envDefine("TEST_XAF_POCKET_ID"),
        "process.env.TEST_XOF_POCKET_ID_4": envDefine("TEST_XOF_POCKET_ID_4"),
        "process.env.TEST_DESTINATION_SUBPOCKET_ID": envDefine("TEST_DESTINATION_SUBPOCKET_ID"),
        "process.env.TEST_SEARCHED_SUBPOCKET_ID": envDefine("TEST_SEARCHED_SUBPOCKET_ID"),
        "process.env.TEST_INVALID_SUBPOCKET_ID": envDefine("TEST_INVALID_SUBPOCKET_ID"),
        "process.env.TEST_INVALID_POCKET_ID": envDefine("TEST_INVALID_POCKET_ID"),
        "process.env.TEST_NON_POCKET_SEARCH_TERM": envDefine("TEST_NON_POCKET_SEARCH_TERM"),
        "process.env.TEST_INVALID_REFERENCE": envDefine("TEST_INVALID_REFERENCE"),
        "process.env.TEST_TRANSFER_AMOUNT": envDefine("TEST_TRANSFER_AMOUNT"),
        "process.env.TEST_TRANSFER_NARRATION": envDefine("TEST_TRANSFER_NARRATION"),
        "process.env.TEST_BANK_TRANSFER_NARRATION": envDefine("TEST_BANK_TRANSFER_NARRATION"),
        "process.env.TEST_INSUFFICIENT_AMOUNT": envDefine("TEST_INSUFFICIENT_AMOUNT"),
        "process.env.TEST_SUBPOCKET_FILTER_EMAIL": envDefine("TEST_SUBPOCKET_FILTER_EMAIL"),
        "process.env.TEST_FILTER_START_DATE": envDefine("TEST_FILTER_START_DATE"),
        "process.env.TEST_FILTER_END_DATE": envDefine("TEST_FILTER_END_DATE"),
      },
    })
  );

  // Get latest downloaded file
  on("task", {
    // Generate the current Google Authenticator (TOTP) code for the Pocket
    // login 2FA step. The secret comes from cypress/support/credentials.js.
    generateTotp: (secret) => {
      if (!secret) {
        throw new Error(
          "generateTotp requires a base32 TOTP secret. Add totpSecret to the " +
          "matching entry in cypress/support/credentials.js."
        );
      }
      return generateSync({
        secret: String(secret).replace(/\s+/g, "").toUpperCase(),
        guardrails: totpGuardrails,
      });
    },

    fetchLatestOtp: (payload) => fetchLatestOtp(payload),

    parsePdf(filePath) {
      const { PDFParse } = require("pdf-parse");
      const fs = require("fs");
      const data = new Uint8Array(fs.readFileSync(filePath));
      const parser = new PDFParse({ data });
      return parser.getText().then((result) => {
        parser.destroy();
        return result.text;
      });
    },

    getLatestDownloadedFile(ext) {
      const downloadsFolder = path.join(
        __dirname,
        "cypress/downloads"
      );

      return new Promise((resolve) => {
        let attempts = 0;
        const maxAttempts = 20;

        const check = () => {
          attempts++;

          if (!fs.existsSync(downloadsFolder)) {
            if (attempts < maxAttempts) {
              setTimeout(check, 500);
            } else {
              resolve(null);
            }
            return;
          }

          const files = fs.readdirSync(downloadsFolder)
            .filter((f) => ext ? f.endsWith(ext) : true);

          if (files.length) {
            const latest = files
              .map((file) => ({
                name: file,
                time: fs.statSync(
                  path.join(downloadsFolder, file)
                ).mtime.getTime(),
              }))
              .sort((a, b) => b.time - a.time)[0].name;
            resolve(path.join(downloadsFolder, latest));
          } else if (attempts < maxAttempts) {
            setTimeout(check, 500);
          } else {
            resolve(null);
          }
        };

        check();
      });
    },

    parseXlsx(filePath) {
      const yauzl = require("yauzl");

      return new Promise((resolve, reject) => {
        yauzl.open(filePath, { lazyEntries: true, autoClose: true }, (err, zipfile) => {
          if (err) return reject(err);

          const parts = {};

          const readEntry = (entry) => {
            zipfile.openReadStream(entry, (readErr, stream) => {
              if (readErr) return reject(readErr);
              const chunks = [];
              stream.on("data", (chunk) => chunks.push(chunk));
              stream.on("error", reject);
              stream.on("end", () => {
                parts[entry.fileName] = Buffer.concat(chunks).toString("utf8");
                zipfile.readEntry();
              });
            });
          };

          zipfile.on("entry", (entry) => {
            if (
              /^xl\/(sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(
                entry.fileName
              )
            ) {
              readEntry(entry);
            } else {
              zipfile.readEntry();
            }
          });

          zipfile.on("error", reject);

          zipfile.on("end", () => {
            try {
              const sharedStrings = parts["xl/sharedStrings.xml"]
                ? extractSharedStrings(parts["xl/sharedStrings.xml"])
                : [];
              const sheetName =
                Object.keys(parts).find((name) =>
                  /^xl\/worksheets\/[^/]+\.xml$/.test(name)
                ) || null;
              if (!sheetName) {
                reject(new Error(`No worksheet found in xlsx: ${filePath}`));
                return;
              }
              resolve(parseWorksheetXml(parts[sheetName], sharedStrings));
            } catch (parseErr) {
              reject(parseErr);
            }
          });

          zipfile.readEntry();
        });
      });
    },

  });

  // Log screenshot information
  on("after:screenshot", (details) => {
    console.log("Screenshot created:", details.path);
  });

  return config;
}

module.exports = defineConfig({
  projectId: "rrx4i7",

  reporter: "mochawesome",

  reporterOptions: {
    reportDir: "cypress/reports",
    overwrite: false,
    html: false,
    json: true,
    embeddedScreenshots: true,
  },

  // Capture screenshot automatically when a test fails
  screenshotOnRunFailure: true,

  // Videos are not needed and cost encoding time at the end of every spec.
  video: false,

  expose: {
    // POCKET_TARGET_URL is the single value shared by CI's wait-on check and
    // Cypress, so both always hit the same environment. CI currently targets
    // production only; staging remains available for local runs.
    baseUrl:
      process.env.POCKET_TARGET_URL ||
      process.env.POCKET_PRODUCTION_URL ||
      process.env.POCKET_STAGING_BASE_URL ||
      process.env.CYPRESS_BASE_URL ||
      "https://flow-v2.seerbitapi.com/",
  },

  // Do not retry automatically. A retry replays the whole scenario, which for
  // these send-money/disbursement flows can duplicate a transaction. It also
  // makes the runner appear stuck: the retry guard in cypress/support/e2e.js
  // throws from the root `beforeEach`, and Cypress then skips every remaining
  // scenario. Failing fast lets the run move straight on to the next scenario.
  retries: {
    runMode: 0,
    openMode: 0,
  },

  defaultCommandTimeout: 10000,
  // The Pocket app is a Next.js deployment served through CloudFront. On a
  // GitHub-hosted runner the first request can take much longer than locally
  // (cold edge cache / TLS setup / WAF latency). Cypress reports a slow first
  // byte as `read ETIMEDOUT` while `cy.visit()` is creating the session, so
  // keep these generous enough that a slow response is not mistaken for an
  // unreachable host.
  pageLoadTimeout: 180000,
  requestTimeout: 60000,
  responseTimeout: 120000,

  // Increase because file download / OTP email polling may take time.
  // The email OTP step uses a 2-minute mailbox timeout; the task itself gets a
  // little longer so it can finish and report its own result/error.
  taskTimeout: 150000,

  e2e: {
    specPattern: "**/*.feature",

    excludeSpecPattern: ["cypress/screenshots/**"],

    downloadsFolder: "cypress/downloads",

    setupNodeEvents,

  },
});