class BulkSendMoneyPage {

    elements = {
        bulkTab: () => cy.contains("a", "Bulk"),
        singleTab: () => cy.contains("a", "Single"),

        sourcePocketDropdown: () =>
            cy.get("img[alt*='flag']")
                .first()
                .closest("div.flex")
                .parent()
                .closest("button"),

        pocketDropdownOptions: () =>
            cy.get(".absolute.z-20 button"),

        uploadInput: () => cy.get('input[type="file"]'),

        uploadSuccessMessage: () => cy.contains("File uploaded:"),

        otpInputs: () =>
            cy.get('input[inputmode="numeric"][maxlength="1"]'),
    };

    // Base URL without a trailing slash, so routes can be joined safely.
    baseUrl() {
        return String(Cypress.expose("baseUrl")).replace(/\/+$/, "");
    }

    openSendMoney() {
        // Navigate straight to the Bulk route instead of clicking the sidebar
        // link. The dashboard does not render `a[href="/send-money/bulk"]` in
        // every environment/build, which made the first scenario fail with
        // "Expected to find element: a[href="/send-money/bulk"], but never
        // found it" even though the account was logged in.
        cy.visit(`${this.baseUrl()}/send-money/bulk`);

        cy.contains("h1", "Send Money", { timeout: 20000 }).should("be.visible");
    }

    openBulkTab() {
        cy.url({ timeout: 15000 }).then((url) => {
            if (!url.includes("/send-money/bulk")) {
                this.elements.bulkTab().click();
                cy.url({ timeout: 15000 }).should("include", "/send-money/bulk");
            }
        });
    }

    selectBankTransfer() {
        cy.contains("button", "Bank transfer").click();
    }

    selectSubPocket() {
        cy.contains("button", "Sub pocket").click();
    }

    selectPrimaryPocket(pocketId) {
        this.elements.sourcePocketDropdown().click();

        this.elements.pocketDropdownOptions()
            .contains(pocketId)
            .click();
    }

    storeBalanceBeforeTransaction() {
        cy.get("form#send-money-form button")
            .first()
            .within(() => {
                cy.get("span.whitespace-nowrap", { timeout: 10000 })
                    .last()
                    .invoke("text")
                    .then((text) => {
                        const balance = parseFloat(text.replace(/[^0-9.]/g, ""));
                        cy.wrap(balance).as("balanceBefore");
                        cy.log(`Balance before transaction from form: ${text.trim()} => ${balance}`);
                    });
            });
    }

    uploadFile(fileName) {
        // Remember which document was uploaded so the batch table can be
        // checked against its transaction count.
        cy.wrap(fileName).as("uploadedFileName");

        this.elements.uploadInput()
            .selectFile(
                `cypress/fixtures/${fileName}`,
                { force: true }
            );
    }

    verifyFileUploaded() {
        this.elements.uploadInput()
            .should("have.prop", "files")
            .its("length")
            .should("eq", 1);
    }

    verifyFileUploadedSuccessfully(fileName) {
        this.elements.uploadSuccessMessage()
            .should("be.visible")
            .and("contain.text", "File uploaded:")
            .and("contain.text", fileName);
    }

    verifyContinueButtonDisabled() {
        cy.contains("button", "Continue")
            .should("be.disabled");
    }

    verifyContinueButtonEnabled() {
        cy.contains("button", "Continue")
            .should("not.be.disabled");
    }

    clickContinue() {
        cy.contains("button", "Continue").first().click();
    }

    verifyTransactionDetailsPageDisplayed() {
        cy.contains("h1", "Transactions details", { timeout: 15000 })
            .should("be.visible");
    }

    verifyTransactionSummaryDisplayed() {
        cy.contains("span", "Valid:", { timeout: 15000 })
            .should("be.visible");

        cy.contains("span", "Invalid:", { timeout: 15000 })
            .should("be.visible");
    }

    captureTransactionCharge() {
        cy.contains("div", "Transaction Charge", { timeout: 15000 })
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                const match = text.match(/(?:₦|NGN)\s*([\d,.]+)/);
                if (match) {
                    const charge = parseFloat(match[1].replace(/,/g, ""));
                    cy.wrap(charge).as("transactionCharge");
                    cy.log(`Transaction charge: ${charge}`);
                }
            });

        cy.contains("div", "Amount", { timeout: 15000 })
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                const match = text.match(/(?:₦|NGN)\s*([\d,.]+)/);
                if (match) {
                    const amount = parseFloat(match[1].replace(/,/g, ""));
                    cy.wrap(amount).as("transactionAmount");
                    cy.log(`Transaction amount: ${amount}`);
                }
            });

        cy.contains("div", "Total Amount", { timeout: 15000 })
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                const match = text.match(/(?:₦|NGN)\s*([\d,.]+)/);
                if (match) {
                    const total = parseFloat(match[1].replace(/,/g, ""));
                    cy.wrap(total).as("totalAmount");
                    cy.log(`Total amount: ${total}`);
                }
            });
    }

    clickContinueOnConfirmation() {
        cy.contains("button", "Continue").last().click();
    }

    validateOtpPage() {
        cy.contains("h2", "Enter One Time Passcode", { timeout: 15000 })
            .should("be.visible");

        cy.contains("Please enter the 6-digit OTP sent to", { timeout: 15000 })
            .should("be.visible");

        cy.get('input[inputmode="numeric"][maxlength="1"]')
            .should("have.length", 6);
    }

    // Payouts are authorised with the authenticator app code (not the emailed
    // OTP), for both bank and sub-pocket bulk payouts.
    validateAuthenticatorPage() {
        cy.contains("h2", "Authenticator Verification", { timeout: 15000 })
            .should("be.visible");

        cy.contains(
            "Open your authenticator app and enter the 6-digit code",
            { timeout: 15000 }
        ).should("be.visible");

        cy.get('input[inputmode="numeric"][maxlength="1"]')
            .should("have.length", 6);
    }

    enterOtp(otp) {
        const otpArray = otp.split("");

        cy.get('input[inputmode="numeric"][maxlength="1"]')
            .each(($input, index) => {
                cy.wrap($input).type(otpArray[index]);
            });
    }

    clickContinueAfterOtp() {
        cy.contains("button", "Continue").last().click();
    }

    validateSuccessfulTransaction() {
        cy.contains(/Payment Successful!|Transaction Successful|Your transaction has been completed successfully|Transaction has been processed/, { timeout: 30000 })
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                const status = text.includes("Successful") ? "Successful" : "Failed";
                cy.wrap(status).as("transactionStatus");
                cy.log(`Transaction status from success page: ${status}`);
            });

        cy.contains("button", "View Transaction History", { timeout: 30000 })
            .should("be.visible")
            .and("not.be.disabled");

        cy.document({ timeout: 15000 }).then((doc) => {
            const text = doc.body.innerText || doc.body.textContent;
            const refMatch = text.match(/([A-Z]{2,3}-S\d{5,})/);
            if (refMatch) {
                cy.wrap(refMatch[1]).as("paymentReference");
                cy.log(`Payment reference: ${refMatch[1]}`);
            } else {
                cy.log(`No payment reference found (first 500 chars): ${text.substring(0, 500)}`);
            }
        });
    }

    // Bulk payouts are submitted as an asynchronous batch. After the
    // authenticator/OTP step the app shows this processing page instead of the
    // old synchronous "Payment Successful" screen.
    validateProcessingPage() {
        cy.contains("h2", /processing your payment/i, { timeout: 30000 })
            .should("be.visible");

        cy.contains(
            "The Batch ID generated for your request is",
            { timeout: 15000 }
        ).should("be.visible");

        cy.contains("We'll email you as soon as we're done", {
            timeout: 15000,
        }).should("be.visible");
    }

    // Capture the Batch ID from the processing page for the follow-up checks.
    captureBatchId() {
        cy.contains("p", /The Batch ID generated for your request is/, {
            timeout: 15000,
        })
            .find("strong")
            .invoke("text")
            .then((text) => {
                const batchId = String(text).trim();
                expect(batchId, "Batch ID should be present").to.match(
                    /^[A-Za-z0-9-]+$/
                );
                cy.wrap(batchId).as("batchId");
                cy.log(`Batch ID: ${batchId}`);
            });
    }

    // Follow the "Click here to track your payment status" link, which opens
    // the batch in the Transactions page.
    clickTrackPaymentStatus() {
        // Assert the href in a callback so the subject stays the anchor:
        // `should("have.attr", "href")` yields the attribute value in Cypress 16.
        cy.contains("a", "Click here to track your payment status", {
            timeout: 15000,
        })
            .should("be.visible")
            .should(($link) => {
                expect($link.attr("href")).to.include("/transactions");
            })
            .click();
    }

    validateBatchStatusPage() {
        cy.get("@batchId").then((batchId) => {
            cy.location("pathname", { timeout: 30000 }).should(
                "include",
                "/transactions"
            );

            cy.location("search", { timeout: 30000 }).should(
                "include",
                `batches_batchId=${batchId}`
            );

            cy.contains("h1", "Transactions", { timeout: 30000 })
                .should("be.visible");

            // Derive the expected transactions from the uploaded document
            // (header row + transaction rows), then verify the batch table row
            // reports the same numbers and the detail page lists the same data.
            cy.get("@uploadedFileName").then((fileName) => {
                cy.task("parseXlsx", `cypress/fixtures/${fileName}`).then((rows) => {
                    const filledRows = (rows || []).filter((row) =>
                        (row || []).some((cell) => String(cell).trim() !== "")
                    );
                    const header = (filledRows[0] || []).map((cell) =>
                        String(cell).trim().toLowerCase()
                    );
                    const headerIndex = (...names) =>
                        header.findIndex((column) =>
                            names.some((name) => column.includes(name))
                        );

                    const amountIndex = headerIndex("amount");
                    const accountIndex = headerIndex(
                        "accountnumber",
                        "account number"
                    );
                    const pocketIndex = headerIndex("pocketid", "pocket id");
                    const nameIndex = headerIndex(
                        "accountname",
                        "account name",
                        "beneficiary",
                        "recipient"
                    );
                    const descriptionIndex = headerIndex("description");

                    const expectedTransactions = filledRows
                        .slice(1)
                        .map((row, index) => {
                            const value = (columnIndex) =>
                                columnIndex >= 0
                                    ? String(row[columnIndex] ?? "").trim()
                                    : "";

                            return {
                                index: index + 1,
                                amount:
                                    value(amountIndex) === ""
                                        ? null
                                        : Number(
                                              value(amountIndex).replace(
                                                  /[^0-9.-]/g,
                                                  ""
                                              )
                                          ),
                                accountNumber: value(accountIndex),
                                pocketId: value(pocketIndex),
                                name: value(nameIndex),
                                description: value(descriptionIndex),
                            };
                        });

                    expect(
                        expectedTransactions.length,
                        `transaction rows in ${fileName}`
                    ).to.be.greaterThan(0);

                    // Reused after the batch ID is clicked to confirm the
                    // detail page lists every uploaded transaction with the
                    // correct account, amount, name, status and date.
                    cy.wrap(expectedTransactions).as(
                        "expectedBatchTransactions"
                    );

                    const readColumns = ($row) => {
                        const $table = $row.closest("table");
                        const headers = [...$table.find("thead th")].map((th) =>
                            th.innerText.trim().toLowerCase()
                        );
                        const cells = [...$row.find("td")].map((td) =>
                            td.innerText.trim()
                        );

                        const column = (name) => {
                            const index = headers.findIndex((header) =>
                                header.includes(name)
                            );
                            expect(
                                index,
                                `"${name}" column in the batch table`
                            ).to.be.greaterThan(-1);
                            return index;
                        };

                        return { headers, cells, column };
                    };

                    const toNumber = (text) =>
                        Number(String(text).replace(/[^0-9.-]/g, ""));

                    const expectedTotal = expectedTransactions.length;

                    // The row is rendered before its counters are populated,
                    // so retry until "Total" reflects the uploaded document.
                    cy.contains("table tbody tr", batchId, { timeout: 30000 })
                        .should("be.visible")
                        .should(($row) => {
                            const { cells, column } = readColumns($row);
                            expect(
                                toNumber(cells[column("total")]),
                                "batch total should match the uploaded document"
                            ).to.eq(expectedTotal);
                        })
                        .then(($row) => {
                            const { cells, column } = readColumns($row);

                            // The row must link to this batch, not just contain
                            // the id somewhere.
                            const $link = $row.find("a").first();
                            expect(
                                $link.attr("href") || "",
                                "batch row link"
                            ).to.include(`/transactions/batches/${batchId}`);

                            const total = toNumber(cells[column("total")]);
                            const pending = toNumber(cells[column("pending")]);
                            const processed = toNumber(cells[column("processed")]);
                            const failed = toNumber(cells[column("failed")]);
                            const status = cells[column("status")] || "";

                            cy.log(
                                `Batch ${batchId}: total=${total}, pending=${pending}, ` +
                                    `processed=${processed}, failed=${failed}, status="${status}"`
                            );

                            // Total must match the uploaded document.
                            expect(
                                total,
                                "batch total should match the uploaded document"
                            ).to.eq(expectedTotal);

                            expect(pending, "pending count").to.be.at.least(0);
                            expect(processed, "processed count").to.be.at.least(0);
                            expect(failed, "failed count").to.be.at.least(0);

                            // While the batch is still running the app shows
                            // "X of Y processing"; Y must be the document count.
                            const progress = status.match(
                                /(\d+)\s*(?:of|\/)\s*(\d+)/i
                            );

                            if (progress) {
                                const inProgress = Number(progress[1]);
                                const statusTotal = Number(progress[2]);

                                expect(
                                    statusTotal,
                                    `status "${status}" should reference all uploaded transactions`
                                ).to.eq(expectedTotal);

                                expect(
                                    inProgress,
                                    `status "${status}" should not exceed the batch total`
                                ).to.be.at.most(expectedTotal);
                            } else if (/completed|successful|success/i.test(status)) {
                                expect(
                                    processed + failed,
                                    `status "${status}" should account for every transaction`
                                ).to.eq(expectedTotal);
                            } else {
                                expect(
                                    status,
                                    "batch status should be processing or completed"
                                ).to.match(/processing|pending|completed|success|failed/i);
                            }
                        });
                });
            });
        });
    }

    // Open the batch from the transactions table to inspect its individual
    // transactions.
    clickBatchId() {
        cy.get("@batchId").then((batchId) => {
            cy.contains("table tbody tr", batchId, { timeout: 30000 })
                .find('a[href*="/transactions/batches/"]')
                .first()
                .should("be.visible")
                .click();
        });
    }

    // The batch detail page lists every transaction in the batch along with
    // its own status (processing / pending / successful / failed, etc.).
    // Each row is cross-checked against the row uploaded in the document.
    validateBatchTransactionStatuses() {
        const STATUS = /(?:^|\b)(processing|pending|successful|success|completed|failed|queued|reversed|initiated|paid)(?=\b|$)/i;

        // The page renders dates in the viewer's locale, so allow today or
        // yesterday in both the browser timezone and Lagos to stay stable
        // across timezones and midnight runs.
        const dateFor = (timeZone, offsetDays = 0) => {
            const parts = new Intl.DateTimeFormat("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone,
            }).formatToParts(new Date(Date.now() + offsetDays * 86400000));
            const part = (type) =>
                (parts.find((entry) => entry.type === type) || {}).value || "";
            return `${part("day")} ${part("month")}, ${part("year")}`;
        };
        const allowedDates = [
            dateFor(undefined, 0),
            dateFor(undefined, -1),
            dateFor("Africa/Lagos", 0),
            dateFor("Africa/Lagos", -1),
        ];

        const normalize = (value) =>
            String(value || "").replace(/\s+/g, "").toLowerCase();

        cy.get("@batchId").then((batchId) => {
            cy.location("pathname", { timeout: 30000 }).should(
                "include",
                `/transactions/batches/${batchId}`
            );

            cy.get("@expectedBatchTransactions", { timeout: 30000 }).then(
                (expectedTransactions) => {
                    const expected = expectedTransactions.length;

                    // The table is populated by an async request, so the first
                    // paint can hold fewer rows than the batch contains. Wait
                    // for either every uploaded transaction to render, or one
                    // full page of results (the table shows 10 per page).
                    const PAGE_SIZE = 10;
                    const expectedOnPage = Math.min(expected, PAGE_SIZE);

                    cy.get("table", { timeout: 60000 })
                        .should(($tables) => {
                            const tables = [...$tables];
                            const rowCount = Math.max(
                                0,
                                ...tables.map(
                                    (table) =>
                                        table.querySelectorAll("tbody tr").length
                                )
                            );

                            expect(
                                rowCount,
                                `transaction rows rendered on the batch detail page (expected ${expectedOnPage} of ${expected})`
                            ).to.be.at.least(expectedOnPage);

                            // The footer ("Showing 2 of 2") reports the real
                            // batch size behind the current page.
                            const doc = tables[0] && tables[0].ownerDocument;
                            const summary = doc
                                ? (doc.body.innerText || "").match(
                                      /showing\s+(\d+)\s+of\s+(\d+)/i
                                  )
                                : null;

                            if (summary) {
                                expect(
                                    Number(summary[2]),
                                    '"Showing X of Y" should reference every uploaded transaction'
                                ).to.be.at.least(expected);
                            }
                        })
                        .then(($tables) => {
                            // If the page has more than one table, validate the
                            // one that holds the most transaction rows.
                            const table = [...$tables].sort(
                                (a, b) =>
                                    b.querySelectorAll("tbody tr").length -
                                    a.querySelectorAll("tbody tr").length
                            )[0];

                            const headers = [
                                ...table.querySelectorAll("thead th"),
                            ].map((th) => th.innerText.trim().toLowerCase());
                            const headerIndex = (...names) =>
                                headers.findIndex((header) =>
                                    names.some((name) => header.includes(name))
                                );

                            const columns = {
                                date: headerIndex("date created", "date"),
                                amount: headerIndex("amount"),
                                reference: headerIndex(
                                    "payment reference",
                                    "reference"
                                ),
                                account: headerIndex(
                                    "account number",
                                    "accountnumber",
                                    "pocket id",
                                    "pocketid",
                                    "pocket"
                                ),
                                status: headerIndex("status"),
                                name: headerIndex(
                                    "account name",
                                    "accountname",
                                    "beneficiary",
                                    "recipient"
                                ),
                            };

                            expect(
                                columns.date,
                                "date created column on the batch detail page"
                            ).to.be.greaterThan(-1);
                            expect(
                                columns.amount,
                                "amount column on the batch detail page"
                            ).to.be.greaterThan(-1);
                            expect(
                                columns.account,
                                "account number column on the batch detail page"
                            ).to.be.greaterThan(-1);
                            expect(
                                columns.status,
                                "status column on the batch detail page"
                            ).to.be.greaterThan(-1);

                            const cellText = (row, columnIndex) => {
                                if (columnIndex < 0) return "";

                                const cell =
                                    row.querySelectorAll("td")[columnIndex];

                                return String(cell?.innerText || "")
                                    .replace(/\s+/g, " ")
                                    .trim();
                            };

                            const rows = [
                                ...table.querySelectorAll("tbody tr"),
                            ].map((row, rowIndex) => {
                                const text = (row.innerText || "")
                                    .replace(/\s+/g, " ")
                                    .trim();
                                const statusMatch = text.match(STATUS);
                                const dateMatch = cellText(
                                    row,
                                    columns.date
                                ).match(
                                    /(\d{1,2}\s+[A-Za-z]{3},?\s+\d{4})/
                                );
                                const amountMatch = cellText(
                                    row,
                                    columns.amount
                                ).match(/([\d,]+(?:\.\d+)?)/);

                                return {
                                    index: rowIndex + 1,
                                    text,
                                    status: statusMatch ? statusMatch[1] : null,
                                    accountNumber: cellText(row, columns.account),
                                    name: cellText(row, columns.name),
                                    date: dateMatch
                                        ? dateMatch[1].replace(/\s+/g, " ")
                                        : "",
                                    amount: amountMatch
                                        ? Number(
                                              amountMatch[1].replace(/,/g, "")
                                          )
                                        : null,
                                    reference: cellText(row, columns.reference),
                                };
                            });

                            cy.log(
                                `Batch ${batchId} detail rows: ` +
                                    (rows
                                        .map(
                                            (row) =>
                                                `#${row.index} account=${row.accountNumber || "?"} ` +
                                                `amount=${row.amount} name=${row.name || "-"} ` +
                                                `status=${row.status || "NO STATUS"} date="${row.date}"`
                                        )
                                        .join(" | ") || "none")
                            );

                            expect(
                                rows.length,
                                "transactions listed on the batch detail page"
                            ).to.eq(expectedOnPage);

                            const references = rows
                                .map((row) => row.reference)
                                .filter(Boolean);

                            if (references.length) {
                                expect(
                                    new Set(references).size,
                                    "payment references should be unique per transaction"
                                ).to.eq(references.length);
                            }

                            rows.forEach((row) => {
                                expect(
                                    row.status,
                                    `transaction #${row.index} should show a status ("${row.text}")`
                                ).to.not.be.null;

                                expect(
                                    row.status,
                                    `transaction #${row.index} status`
                                ).to.match(STATUS);

                                expect(
                                    row.date,
                                    `transaction #${row.index} should show a date created ("${row.text}")`
                                ).to.match(/^\d{1,2} [A-Za-z]{3}, \d{4}$/);

                                expect(
                                    allowedDates,
                                    `transaction #${row.index} date created should be today ("${row.date}")`
                                ).to.include(row.date);

                                expect(
                                    row.amount,
                                    `transaction #${row.index} should show an amount ("${row.text}")`
                                ).to.be.a("number");
                            });

                            // Each uploaded transaction must appear exactly
                            // once, to the same account/pocket and for the same
                            // amount. Names are compared when the view shows
                            // them; the bank batch table currently does not.
                            const used = new Set();

                            expectedTransactions.forEach((expectedTransaction) => {
                                const expectedId = normalize(
                                    expectedTransaction.accountNumber ||
                                        expectedTransaction.pocketId
                                );

                                const matchIndex = rows.findIndex(
                                    (row, rowIndex) =>
                                        !used.has(rowIndex) &&
                                        expectedId !== "" &&
                                        normalize(row.accountNumber) ===
                                            expectedId
                                );

                                expect(
                                    matchIndex,
                                    `uploaded transaction #${expectedTransaction.index} ` +
                                        `(${expectedId}, ${expectedTransaction.amount}) should be listed`
                                ).to.be.greaterThan(-1);

                                used.add(matchIndex);
                                const row = rows[matchIndex];

                                if (expectedTransaction.amount !== null) {
                                    expect(
                                        row.amount,
                                        `transaction #${row.index} amount should match the uploaded document`
                                    ).to.eq(expectedTransaction.amount);
                                }

                                if (expectedTransaction.name) {
                                    if (row.name) {
                                        expect(
                                            normalize(row.name),
                                            `transaction #${row.index} name should match the uploaded document`
                                        ).to.include(
                                            normalize(expectedTransaction.name)
                                        );
                                    } else {
                                        cy.log(
                                            `Transaction #${row.index}: the batch table has no name column, ` +
                                                `so "${expectedTransaction.name}" cannot be verified on this view`
                                        );
                                    }
                                }

                                cy.log(
                                    `Transaction #${row.index}: ${
                                        row.name || expectedTransaction.name || "-"
                                    } (${row.accountNumber}) ${row.status} on ${row.date}`
                                );
                            });
                        });
                }
            );
        });
    }

    validateBalanceDebited() {
        cy.get("@totalAmount").then((totalAmount) => {
            cy.get("@transactionCharge").then((transactionCharge) => {
                const transactionAmount = totalAmount - transactionCharge;
                cy.log(`Derived transaction amount: ${totalAmount} - ${transactionCharge} = ${transactionAmount}`);

                cy.contains("p", "Amount Transferred", { timeout: 30000 })
                    .should("be.visible")
                    .parent()
                    .contains("p", /₦|NGN/)
                    .invoke("text")
                    .then((text) => {
                        const match = text.match(/(?:₦|NGN)\s*([\d,.]+)/);
                        if (match) {
                            const transferredAmount = parseFloat(match[1].replace(/,/g, ""));
                            cy.log(`Amount transferred on success page: ${transferredAmount}`);
                            expect(transferredAmount).to.be.closeTo(transactionAmount, 0.01);
                        }
                    });
            });
        });
    }

    clickViewTransactionHistory() {
        cy.contains("button", "View Transaction History")
            .should("be.visible")
            .and("not.be.disabled")
            .click();
    }

    validateDisbursementPage() {
        cy.url({ timeout: 30000 }).should("include", "/transactions");

        cy.contains("h1", "Transactions", { timeout: 30000 })
            .should("be.visible");

        cy.contains("button", "Disbursement", { timeout: 15000 })
            .should("be.visible");
    }

    validateTransactionInDisbursementTable() {
        cy.get("table.min-w-full", { timeout: 30000 })
            .should("be.visible");

        cy.get("@paymentReference").then((ref) => {
            const refPrefix = ref.substring(0, 12);
            cy.log(`Verifying transaction in disbursement table for ref: ${ref}`);

            cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
                .should("be.visible")
                .clear()
                .type(refPrefix);

            cy.get("table.min-w-full tbody tr", { timeout: 15000 })
                .should("have.length.gte", 1);

            cy.get("table.min-w-full tbody tr")
                .first()
                .then(($row) => {
                    const rowText = Cypress.$($row).text();
                    cy.log(`Transaction row: ${rowText.substring(0, 300)}`);
                    expect(rowText).to.include(refPrefix);
                    expect(rowText).to.match(/Successful|Completed/);
                });
        });
    }

    validatePaymentReferenceInDisbursementTable() {
        cy.get("@paymentReference").then((ref) => {
            const refPrefix = ref.substring(0, 12);
            cy.get("table.min-w-full tbody tr")
                .first()
                .within(() => {
                    cy.get("td")
                        .eq(2)
                        .invoke("text")
                        .then((text) => {
                            cy.log(`Payment reference in disbursement table: ${text.trim()}, expected prefix: ${refPrefix}`);
                            expect(text.trim()).to.include(refPrefix);
                        });
                });
        });
    }

    validateTransactionStatusInDisbursementTable() {
        cy.get("@transactionStatus").then((status) => {
            cy.get("table.min-w-full tbody tr")
                .first()
                .within(() => {
                    cy.get("td")
                        .eq(3)
                        .invoke("text")
                        .then((text) => {
                            cy.log(`Status in disbursement table: ${text.trim()}, expected: ${status}`);
                            expect(text.trim()).to.equal(status);
                        });
                });
        });
    }

    validateAmountInDisbursementTable() {
        cy.get("@transactionCharge").then((transactionCharge) => {
            cy.get("@totalAmount").then((totalAmount) => {
                cy.get("@paymentReference").then((ref) => {
                    cy.get("@transactionStatus").then((status) => {
                        const transactionAmount = totalAmount - transactionCharge;
                        cy.log(`Expected amount in disbursement table: ${transactionAmount}`);

                        cy.get("table.min-w-full tbody tr")
                            .first()
                            .within(() => {
                                cy.get("td")
                                    .eq(0)
                                    .invoke("text")
                                    .then((text) => {
                                        const match = text.match(/NGN\s*([\d,.]+)/);
                                        if (match) {
                                            const tableAmount = parseFloat(match[1].replace(/,/g, ""));
                                            cy.log(`Amount in disbursement table: ${tableAmount}`);
                                            expect(tableAmount).to.equal(transactionAmount);
                                        }
                                    });
                            });
                    });
                });
            });
        });
    }

    validateBalanceInDisbursementTable() {
        cy.get("@balanceBefore").then((balanceBefore) => {
            cy.get("@transactionCharge").then((transactionCharge) => {
                cy.get("@totalAmount").then((totalAmount) => {
                    const transactionAmount = totalAmount - transactionCharge;

                    const expectedBalances = [
                        balanceBefore - transactionAmount,
                        balanceBefore - totalAmount,
                    ];

                    cy.log(
                        `Expected balance in disbursement table: one of ${expectedBalances.join(", ")}`
                    );

                    cy.get("table.min-w-full tbody tr")
                        .first()
                        .within(() => {
                            cy.get("td")
                                .eq(4)
                                .invoke("text")
                                .then((text) => {
                                    const match = text.match(/NGN\s*([\d,.]+)/);
                                    expect(
                                        match,
                                        `Balance cell should contain an NGN amount, got "${text.trim()}"`
                                    ).to.not.be.null;

                                    const tableBalance = parseFloat(match[1].replace(/,/g, ""));
                                    cy.log(`Balance in disbursement table: ${tableBalance}`);

                                    const matchesExpected = expectedBalances.some(
                                        (expected) => Math.abs(tableBalance - expected) <= 0.01
                                    );

                                    expect(
                                        matchesExpected,
                                        `Balance ${tableBalance} should match one of ${expectedBalances.join(", ")}`
                                    ).to.be.true;
                                });
                        });
                });
            });
        });
    }

    clickTransactionPaymentReferenceLink() {
        cy.get("@paymentReference").then((ref) => {
            cy.log(`Navigating to transaction details for ref: ${ref}`);
            const baseUrl = Cypress.expose("baseUrl");
            cy.visit(`${baseUrl}/transactions/${ref}?tab=disbursement`);
        });
    }

    validateTransactionDetailsPage() {
        cy.url({ timeout: 30000 }).should("include", "/transactions/");

        cy.get("h2", { timeout: 60000 }).contains("Sender Information")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Receiver Information")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Transaction Details")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Breakdown of Amounts")
            .should("be.visible");

        cy.contains("button", "Print Receipt", { timeout: 15000 })
            .should("be.visible");

        cy.contains("button", "Download Receipt", { timeout: 15000 })
            .should("be.visible");
    }

    getTransactionSection(sectionTitle) {
        return cy.contains("h2", sectionTitle)
            .should("be.visible")
            .next(".space-y-4")
            .should("be.visible");
    }

    validateTransactionField(sectionTitle, fieldLabel, expectedValue = null) {
        this.getTransactionSection(sectionTitle)
            .within(() => {
                cy.contains("span", fieldLabel)
                    .should("be.visible")
                    .closest("div.flex")
                    .within(() => {
                        cy.contains("span", fieldLabel)
                            .should("be.visible");

                        cy.get("span")
                            .last()
                            .should("be.visible")
                            .and("not.be.empty")
                            .then(($value) => {
                                if (expectedValue !== null) {
                                    expect($value.text().trim()).to.contain(expectedValue);
                                }
                            });
                    });
            });
    }

    validateTransactionDetailsInformation() {
        cy.get("@paymentReference").then((ref) => {
            cy.get("@sourcePocketId").then((sourcePocket) => {
                cy.get("@destinationPocketId").then((destinationPocket) => {
                    cy.log(`Validating details: ref=${ref}, from=${sourcePocket}, to=${destinationPocket}`);

                    cy.get("main", { timeout: 15000 })
                        .find(".text-4xl")
                        .should("be.visible")
                        .invoke("text")
                        .should("match", /NGN\s*[\d,.]+/);

                    cy.get("main")
                        .find(".inline-flex")
                        .should("be.visible")
                        .and("contain.text", "Successful");

                    cy.get("main span.font-mono", { timeout: 15000 })
                        .first()
                        .should("be.visible")
                        .invoke("text")
                        .then((primaryRef) => {
                            expect(primaryRef.trim()).to.equal(ref);
                        });

                    cy.get("main span.font-mono", { timeout: 15000 })
                        .eq(1)
                        .should("be.visible")
                        .invoke("text")
                        .should("have.length.greaterThan", 0)
                        .then((txId) => {
                            cy.wrap(txId.trim()).as("transactionId");
                        });

                    this.validateTransactionField("Sender Information", "Sender Name");
                    this.validateTransactionField("Sender Information", "Account Number", sourcePocket);
                    this.validateTransactionField("Sender Information", "Bank Name");

                    this.validateTransactionField("Transaction Details", "Transaction ID");
                    this.validateTransactionField("Transaction Details", "Transaction Type", "TRANSFER");
                    this.validateTransactionField("Transaction Details", "Date and Time");
                    this.validateTransactionField("Transaction Details", "Payment Channel");
                    this.validateTransactionField("Transaction Details", "Narration", `Debited:${sourcePocket}`);

                    this.validateTransactionField("Breakdown of Amounts", "Transfer Amount");

                    this.validateTransactionField("Receiver Information", "Receiver Name");
                    this.validateTransactionField("Receiver Information", "Account Number", destinationPocket);
                    this.validateTransactionField("Receiver Information", "Bank Name");
                });
            });
        });
    }

    captureTransactionDetails() {
        cy.get("main", { timeout: 15000 })
            .find(".text-4xl")
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                cy.wrap(text.trim()).as("capturedAmount");
                cy.log(`Captured amount: ${text.trim()}`);
            });

        cy.get("@paymentReference").then((ref) => {
            cy.wrap(ref).as("capturedReference");
            cy.log(`Captured reference: ${ref}`);
        });

        this.getTransactionSection("Sender Information")
            .within(() => {
                cy.contains("span", "Sender Name")
                    .closest("div.flex")
                    .within(() => {
                        cy.get("span").last()
                            .invoke("text")
                            .then((text) => {
                                cy.wrap(text.trim()).as("capturedSender");
                                cy.log(`Captured sender: ${text.trim()}`);
                            });
                    });
            });

        this.getTransactionSection("Receiver Information")
            .within(() => {
                cy.contains("span", "Receiver Name")
                    .closest("div.flex")
                    .within(() => {
                        cy.get("span").last()
                            .invoke("text")
                            .then((text) => {
                                cy.wrap(text.trim()).as("capturedReceiver");
                                cy.log(`Captured receiver: ${text.trim()}`);
                            });
                    });
            });

        this.getTransactionSection("Transaction Details")
            .within(() => {
                cy.contains("span", "Narration")
                    .closest("div.flex")
                    .within(() => {
                        cy.get("span").last()
                            .invoke("text")
                            .then((text) => {
                                cy.wrap(text.trim()).as("capturedDescription");
                                cy.log(`Captured description: ${text.trim()}`);
                            });
                    });
            });

        cy.get("@transactionStatus").then((status) => {
            cy.wrap(status).as("capturedStatus");
            cy.log(`Captured status: ${status}`);
        });
    }

    validatePrintReceipt() {
        cy.contains("button", "Print Receipt", { timeout: 15000 })
            .should("be.visible")
            .and("not.be.disabled");
    }

    validateDownloadReceipt() {
        cy.get("@capturedAmount").then((amount) => {
            cy.get("@capturedReference").then((reference) => {
                cy.get("@capturedSender").then((sender) => {
                    cy.get("@capturedReceiver").then((receiver) => {
                        cy.get("@capturedDescription").then((description) => {
                            cy.get("@capturedStatus").then((status) => {
                                cy.log(`Validating receipt against: amount=${amount}, ref=${reference}, sender=${sender}, receiver=${receiver}, desc=${description}, status=${status}`);

                                cy.contains("button", "Download Receipt", { timeout: 15000 })
                                    .should("be.visible")
                                    .and("not.be.disabled")
                                    .click();

                                cy.task("getLatestDownloadedFile", ".pdf").then((filePath) => {
                                    cy.task("parsePdf", filePath).then((receiptText) => {
                                        cy.log(`PDF text (first 500 chars): ${receiptText.substring(0, 500)}`);

                                        const normalizedText = receiptText.replace(/\s+/g, "");
                                        const normalizedAmount = amount.replace(/\s+/g, "");
                                        const normalizedReference = reference.replace(/\s+/g, "");
                                        const normalizedSender = sender.replace(/\s+/g, "");
                                        const normalizedReceiver = receiver.replace(/\s+/g, "");
                                        const normalizedStatus = status.replace(/\s+/g, "");

                                        expect(normalizedText).to.contain(normalizedAmount);
                                        expect(normalizedText).to.contain(normalizedReference);
                                        expect(normalizedText).to.contain(normalizedSender);
                                        expect(normalizedText).to.contain(normalizedReceiver);
                                        expect(normalizedText).to.contain(normalizedStatus);
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    }

    goBackToDisbursementTable() {
        cy.go("back");

        cy.url({ timeout: 30000 }).should("include", "/transactions");

        cy.get("table.min-w-full", { timeout: 30000 })
            .should("be.visible");

        cy.contains("h1", "Transactions", { timeout: 30000 })
            .should("be.visible");
    }

    validateChargeInDisbursementTable() {
        cy.get("table.min-w-full", { timeout: 30000 })
            .should("be.visible");

        cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
            .should("be.visible")
            .clear()
            .type("Charge-");

        cy.get("table.min-w-full tbody tr", { timeout: 15000 }).then(($rows) => {
            let chargeFound = false;

            $rows.each((i, row) => {
                const rowText = Cypress.$(row).text();
                if (rowText.includes("Charge-")) {
                    chargeFound = true;
                    cy.log(`Charge row found: ${rowText.substring(0, 300)}`);
                }
            });

            expect(chargeFound, "Charge- entry should exist in the disbursement table (app bug if absent)").to.be.true;
            cy.wrap(chargeFound).as("chargeFound");
        });
    }

    validateChargePaymentReferenceInDisbursementTable() {
        cy.get("@paymentReference").then((ref) => {
            const chargePrefix = ref.replace("JIN-", "Charge-").substring(0, 15);
            cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
                .should("be.visible")
                .clear()
                .type("Charge-");

            cy.get("table.min-w-full tbody tr")
                .first()
                .within(() => {
                    cy.get("td")
                        .eq(2)
                        .invoke("text")
                        .then((text) => {
                            cy.log(`Charge reference in disbursement table: ${text.trim()}, expected prefix: ${chargePrefix}`);
                            expect(text.trim()).to.include(chargePrefix);
                        });
                });
        });
    }

    validateChargeTransactionStatusInDisbursementTable() {
        cy.get("@transactionStatus").then((status) => {
            cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
                .should("be.visible")
                .clear()
                .type("Charge-");

            cy.get("table.min-w-full tbody tr")
                .first()
                .within(() => {
                    cy.get("td")
                        .eq(3)
                        .invoke("text")
                        .then((text) => {
                            cy.log(`Charge status in disbursement table: ${text.trim()}, expected: ${status}`);
                            expect(text.trim()).to.equal(status);
                        });
                });
        });
    }

    validateChargeAmountInDisbursementTable() {
        cy.get("@transactionCharge").then((transactionCharge) => {
            cy.get("@paymentReference").then((ref) => {
                cy.get("@transactionStatus").then((status) => {
                    const chargePrefix = ref.replace("JIN-", "Charge-").substring(0, 15);
                    cy.log(`Expected charge reference prefix: ${chargePrefix}`);

                    cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
                        .should("be.visible")
                        .clear()
                        .type("Charge-");

                    cy.get("table.min-w-full tbody tr")
                        .first()
                        .within(() => {
                            cy.get("td")
                                .eq(0)
                                .invoke("text")
                                .then((text) => {
                                    const match = text.match(/NGN\s*([\d,.]+)/);
                                    if (match) {
                                        const tableCharge = parseFloat(match[1].replace(/,/g, ""));
                                        cy.log(`Charge amount in disbursement table: ${tableCharge}`);
                                        expect(tableCharge).to.equal(transactionCharge);
                                    }
                                });
                        });
                });
            });
        });
    }

    validateBalanceAfterChargeInDisbursementTable() {
        cy.get("@balanceBefore").then((balanceBefore) => {
            cy.get("@transactionCharge").then((transactionCharge) => {
                cy.get("@totalAmount").then((totalAmount) => {
                    const expectedBalances = [
                        balanceBefore - transactionCharge,
                        balanceBefore - totalAmount,
                    ];

                    cy.log(
                        `Expected balance after charge: one of ${expectedBalances.join(", ")}`
                    );

                    cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
                        .should("be.visible")
                        .clear()
                        .type("Charge-");

                    cy.get("table.min-w-full tbody tr")
                        .first()
                        .within(() => {
                            cy.get("td")
                                .eq(4)
                                .invoke("text")
                                .then((text) => {
                                    const match = text.match(/NGN\s*([\d,.]+)/);
                                    expect(
                                        match,
                                        `Balance cell should contain an NGN amount, got "${text.trim()}"`
                                    ).to.not.be.null;

                                    const tableBalance = parseFloat(match[1].replace(/,/g, ""));
                                    cy.log(`Balance after charge in disbursement table: ${tableBalance}`);

                                    const matchesExpected = expectedBalances.some(
                                        (expected) => Math.abs(tableBalance - expected) <= 0.01
                                    );

                                    expect(
                                        matchesExpected,
                                        `Balance ${tableBalance} should match one of ${expectedBalances.join(", ")}`
                                    ).to.be.true;
                                });
                        });
                });
            });
        });
    }

    clickChargePaymentReferenceLink() {
        cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
            .should("be.visible")
            .clear()
            .type("Charge-");

        cy.get("table.min-w-full tbody tr")
            .first()
            .within(() => {
                cy.get("td")
                    .eq(2)
                    .find("a")
                    .first()
                    .invoke("attr", "href")
                    .then((href) => {
const baseUrl = Cypress.expose("baseUrl");
                        cy.visit(`${baseUrl}${href}`);
                    });
            });
    }

    validateChargeDetailsPage() {
        cy.url({ timeout: 30000 }).should("include", "/transactions/");

        cy.get("h2", { timeout: 60000 }).contains("Sender Information")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Receiver Information")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Transaction Details")
            .should("be.visible");

        cy.contains("button", "Print Receipt", { timeout: 15000 })
            .should("be.visible");

        cy.contains("button", "Download Receipt", { timeout: 15000 })
            .should("be.visible");
    }

    validateChargeDetailsInformation() {
        this.validateTransactionField("Transaction Details", "Transaction Type", "FEE");
        this.validateTransactionField("Sender Information", "Sender Name");
        this.validateTransactionField("Receiver Information", "Account Number", "SEERBIT");
    }

    validateInvalidOtpError() {
        // Production copy is "Invalid TOTP code. Please review and try again.",
        // while older builds said "Invalid OTP". Accept both spellings.
        cy.get("p", { timeout: 30000 })
            .contains(
                /invalid\s+(?:otp|totp)|(?:otp|totp).*(?:invalid|failed|incorrect)|verification failed/i
            )
            .should("be.visible");
    }

    validateSamePocketTransferError() {
        cy.contains("Payment Failed!", { timeout: 30000 }).should("be.visible");
        cy.get("p", { timeout: 15000 }).contains("Same pocket transfer not allowed").should("be.visible");
    }
}

export default new BulkSendMoneyPage();
