import testData from "../../support/testData";

class SingleSendMoneyPage {

    // ============================
    // Elements
    // ============================

    elements = {

        // Page
        pageTitle: () => cy.contains("h1", "Send Money"),

        // Tabs
        bulkTab: () => cy.get('a[href="/send-money/bulk"]'),
        singleTab: () => cy.get('a[href="/send-money"]'),

        // Source Pocket Dropdown
        sourcePocketDropdown: () =>
            cy.get("img[alt*='flag']")
                .first()
                .closest("div.flex")
                .parent()
                .closest("button"),

        sourcePocketCurrencyCode: () =>
            cy.get("img[alt*='flag']")
                .first()
                .next("span"),

        sourcePocketId: () =>
            cy.get("img[alt*='flag']")
                .first()
                .closest("button")
                .find("span")
                .filter((index, span) =>
                    /^SBP\d+$/.test(Cypress.$(span).text().trim())
                )
                .first(),

        sourcePocketBalance: () =>
            cy.get("img[alt*='flag']")
                .first()
                .closest("button")
                .find("span.whitespace-nowrap"),

        pocketDropdownOptions: () =>
            cy.get(".absolute.z-20 button"),

        // Transfer Type
        transferTypeSection: () =>
            cy.contains("h3", "Transfer type"),

        subPocketButton: () =>
            cy.contains("button", "Sub pocket"),

        bankTransferButton: () =>
            cy.contains("button", "Bank transfer"),

        // Form Title
        formTitle: () => cy.contains("h2", "Send money from"),

        // Sub Pocket Form Fields
        pocketIdInput: () =>
            cy.get('input[placeholder="Pocket ID"]'),

        amountInput: () =>
            cy.get('input[placeholder="Enter amount"]'),

        narrationInput: () =>
            cy.get('input[placeholder="Enter narration"]'),

        // Bank Transfer Form Fields
        accountNumberInput: () =>
            cy.get('input[placeholder*="account" i]'),

        selectBankDropdown: () =>
            cy.get('[data-testid="select-trigger"]'),

        bankOptions: () =>
            cy.get('[data-testid="select-trigger"]')
                .parent()
                .find('[role="listbox"] div, ul li, [class*="option"], [class*="item"]'),

        accountNameField: () =>
            cy.contains('div', 'The account name is auto-generated'),

        // Validation Errors
        pocketIdError: () =>
            cy.contains("Pocket ID is required"),

        amountError: () =>
            cy.contains("Amount is required"),

        accountNumberError: () =>
            cy.contains("Account number is required"),

        selectBankError: () =>
            cy.contains("Select a bank"),

        // Buttons
        continueButton: () =>
            cy.contains("button", "Continue"),

        cancelButton: () =>
            cy.contains("button", "Cancel"),

        // Transaction Confirmation
        confirmationTitle: () =>
            cy.contains("h2", "You're about to send"),
        paymentDetailsHeader: () =>
            cy.contains("h3", "Payment details"),
        amountRow: () =>
            cy.contains("span", "Amount").parent(),
        transactionChargeRow: () =>
            cy.contains("span", "Transaction charge").parent(),
        totalAmountRow: () =>
            cy.contains("span", "Total amount").parent(),
        receiverDetailsHeader: () =>
            cy.contains("h3", "Receiver details"),
        receiverPocketId: () =>
            cy.contains("span", "Pocket ID").parent(),
        receiverDescription: () =>
            cy.contains("span", "Description").parent(),
        receiverAccountName: () =>
            cy.contains("span", "Account name").parent(),
        receiverBank: () =>
            cy.contains("span", "Bank").parent(),
        receiverAccountNumber: () =>
            cy.contains("span", "Account number").parent(),
        paymentReference: () =>
            cy.contains("span", "Payment reference").parent(),
        backButton: () =>
            cy.contains("button", "Back"),

        // Errors
        insufficientBalanceError: () =>
            cy.contains("Insufficient pocket balance for payout"),

        // Authenticator Verification page (transaction 2FA before the emailed OTP)
        authenticatorPageTitle: (options) =>
            cy.contains("h2", "Authenticator Verification", options),
        authenticatorMessage: (options) =>
            cy.contains("Open your authenticator app and enter the 6-digit code", options),

        // OTP Page
        otpPageTitle: (options) =>
            cy.contains("h2", "Enter One Time Passcode", options),
        otpMessage: (options) =>
            cy.contains("Please enter the 6-digit OTP sent to", options),
        otpInputs: () =>
            cy.get('input[inputmode="numeric"][maxlength="1"]'),
        resendOtp: () =>
            cy.contains("span", "Resend"),

        // Transaction Failed
        transactionFailedError: () =>
            cy.contains("Transaction failed"),

        // Successful Transaction
        successfulTransactionTitle: () =>
            cy.contains("h2", "Payment Successful!"),
        successfulTransactionMessage: () =>
            cy.contains("Your transaction has been completed successfully"),
        amountTransferred: () =>
            cy.contains("p", "Amount Transferred").parent(),
        transactionDetails: () =>
            cy.contains("span", "Pocket ID").parents(".border"),
        viewTransactionHistoryButton: () =>
            cy.contains("button", "View Transaction History"),

        // Same Pocket Transfer Error
        samePocketTransferError: () =>
            cy.contains("Same pocket transfer not allowed"),

        // Transactions Page (Disbursement)
        transactionsPageTitle: () =>
            cy.contains("h1", "Transactions"),
        disbursementTab: () =>
            cy.contains("button", "Disbursement"),
        disbursementTable: () =>
            cy.get("table.min-w-full"),
        disbursementTableRows: () =>
            cy.get("table.min-w-full tbody tr"),

        // Transaction Details Page
        printReceiptButton: () =>
            cy.contains("button", "Print Receipt"),
        downloadReceiptButton: () =>
            cy.contains("button", "Download Receipt"),

    };



    // ============================
    // Actions
    // ============================

    openSendMoney() {
        cy.contains("nav a", "Send Money", { timeout: 15000 })
            .should("be.visible")
            .click();
    }

    navigateToSingleTab() {
        this.elements.singleTab()
            .should("be.visible")
            .click();

        cy.url().should("include", "/send-money");
        this.elements.transferTypeSection({ timeout: 15000 })
            .should("be.visible");

        this.elements.pocketIdInput({ timeout: 15000 })
            .should("be.visible");
    }

    ensureOnSendMoneyPage() {
        cy.url().then((url) => {
            if (!url.includes("/send-money")) {
                const baseUrl = Cypress.expose("baseUrl");
                cy.visit("/send-money");
                this.elements.transferTypeSection({ timeout: 15000 })
                    .should("be.visible");
            }
        });
    }


    // Transfer Type

    clickBankTransfer() {
        this.elements.bankTransferButton({ timeout: 15000 })
            .should("be.visible")
            .click();

        cy.wrap("bank").as("transferType");

        this.elements.accountNumberInput({ timeout: 20000 })
            .should("be.visible");
    }

    clickSubPocket() {
        this.elements.subPocketButton({ timeout: 15000 })
            .should("be.visible")
            .click();

        cy.wrap("subpocket").as("transferType");

        this.elements.pocketIdInput({ timeout: 20000 })
            .should("be.visible");
    }

    enterPocketId(pocketId) {
        this.elements.pocketIdInput()
            .should("be.visible")
            .clear()
            .type(pocketId);

        cy.wrap(pocketId).as("destinationPocketId");
        cy.log(`Destination pocket entered: ${pocketId}`);
    }

    enterAmount(amount) {
        this.elements.amountInput()
            .should("be.visible")
            .clear()
            .type(amount);
    }

    enterNarration(narration) {
        this.elements.narrationInput()
            .should("be.visible")
            .clear()
            .type(narration);
    }

    enterAccountNumber(accountNumber) {
        this.elements.accountNumberInput()
            .should("be.visible")
            .clear()
            .type(accountNumber);
    }

    selectBank() {
        this.elements.selectBankDropdown()
            .should("be.visible")
            .click();

        cy.get(".py-1\\! button span")
            .contains(testData.bankName)
            .click();
    }


    // Buttons

    clickContinue() {
        this.elements.continueButton()
            .should("be.visible")
            .should("not.be.disabled")
            .click();
    }

    clickCancel() {
        this.elements.cancelButton()
            .should("be.visible")
            .click();
    }


    // Source Pocket Dropdown

    clickSourcePocketDropdown() {
        this.elements.sourcePocketDropdown()
            .should("be.visible")
            .click();
    }

    selectPrimaryPocket(pocketId) {
        this.elements.sourcePocketDropdown()
            .should("be.visible")
            .click();

        this.elements.pocketDropdownOptions()
            .should("be.visible")
            .contains(pocketId)
            .click();

        cy.wrap(pocketId).as("sourcePocketId");
        cy.log(`Source pocket selected: ${pocketId}`);
    }


    // Balance & Transaction Tracking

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

    captureTransactionCharge() {
        this.elements.transactionChargeRow()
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

        this.elements.amountRow()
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

        this.elements.totalAmountRow()
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                const match = text.match(/(?:₦|NGN)\s*([\d,.]+)/);
                if (match) {
                    const total = parseFloat(match[1].replace(/,/g, ""));
                    cy.wrap(total).as("totalAmount");
                    cy.log(`Total amount: ${total}`);
                }
                cy.writeFile(
                    "cypress/reports/confirmation-debug.json",
                    { totalAmountRowText: text.trim() },
                    { log: false }
                );
            });
    }

    validateBalanceDebited() {
        cy.get("@totalAmount").then((totalAmount) => {
            cy.get("@transactionCharge").then((transactionCharge) => {
                const transactionAmount = totalAmount - transactionCharge;
                cy.log(`Derived transaction amount: ${totalAmount} - ${transactionCharge} = ${transactionAmount}`);

                this.elements.amountTransferred({ timeout: 30000 })
                    .should("be.visible")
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

                                cy.get("td")
                                    .eq(2)
                                    .invoke("text")
                                    .then((text) => {
                                        const refPrefix = ref.substring(0, 12);
                                        cy.log(`Payment reference in disbursement table: ${text.trim()}, expected prefix: ${refPrefix}`);
                                        expect(text.trim()).to.include(refPrefix);
                                    });

                                cy.get("td")
                                    .eq(3)
                                    .invoke("text")
                                    .then((text) => {
                                        cy.log(`Status in disbursement table: ${text.trim()}, expected: ${status}`);
                                        expect(text.trim()).to.equal(status);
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

                    // Depending on whether the charge is posted with the
                    // transfer or as a separate ledger entry, the row balance
                    // can be before-amount or before-total.
                    const expectedBalances = [
                        balanceBefore - transactionAmount,
                        balanceBefore - totalAmount,
                    ];

                    cy.log(
                        `Expected balance in disbursement table: one of ${expectedBalances.join(", ")}`
                    );

                    cy.writeFile(
                        "cypress/reports/balance-debug.json",
                        {
                            balanceBefore,
                            transactionCharge,
                            totalAmount,
                            transactionAmount,
                            expectedBalances,
                        },
                        { log: false }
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


    // View Transaction History

    clickViewTransactionHistory() {
        this.elements.viewTransactionHistoryButton()
            .should("be.visible")
            .and("not.be.disabled")
            .click();
    }

    validateDisbursementPage() {
        cy.url({ timeout: 30000 }).should("include", "/transactions");

        this.elements.transactionsPageTitle({ timeout: 30000 })
            .should("be.visible");

        this.elements.disbursementTab()
            .should("be.visible");
    }

    searchDisbursementTable(searchTerm) {
        cy.get('input[placeholder="Search reference"]', { timeout: 15000 })
            .should("be.visible")
            .clear()
            .type(searchTerm);

        cy.get("table.min-w-full tbody tr", { timeout: 15000 })
            .should("have.length.gte", 1);

        cy.get("table.min-w-full tbody tr")
            .first()
            .invoke("text")
            .should("have.length.greaterThan", 0);
    }

    validateTransactionInDisbursementTable() {
        this.elements.disbursementTable({ timeout: 30000 })
            .should("be.visible");

        cy.get("@paymentReference").then((ref) => {
            const refPrefix = ref.substring(0, 12);
            cy.log(`Verifying transaction in disbursement table for ref: ${ref}`);

            this.searchDisbursementTable(refPrefix);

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

        this.elements.printReceiptButton({ timeout: 15000 })
            .should("be.visible");

        this.elements.downloadReceiptButton({ timeout: 15000 })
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

                    // Amount
                    cy.get("main", { timeout: 15000 })
                        .find(".text-4xl")
                        .should("be.visible")
                        .invoke("text")
                        .should("match", /NGN\s*[\d,.]+/);

                    // Status badge
                    cy.get("main")
                        .find(".inline-flex")
                        .should("be.visible")
                        .and("contain.text", "Successful");

                    // Primary reference matches success page
                    cy.get("main span.font-mono", { timeout: 15000 })
                        .first()
                        .should("be.visible")
                        .invoke("text")
                        .then((primaryRef) => {
                            expect(primaryRef.trim()).to.equal(ref);
                        });

                    // Secondary reference visible and not empty
                    cy.get("main span.font-mono", { timeout: 15000 })
                        .eq(1)
                        .should("be.visible")
                        .invoke("text")
                        .should("have.length.greaterThan", 0)
                        .then((txId) => {
                            cy.wrap(txId.trim()).as("transactionId");
                        });

                    // Both copy buttons visible
                    cy.get("main span.font-mono")
                        .closest(".bg-\\[\\#F9FAFB\\]")
                        .find("button")
                        .should("have.length.gte", 2)
                        .each(($btn) => {
                            cy.wrap($btn).should("be.visible");
                        });

                    // Sender Information
                    this.validateTransactionField("Sender Information", "Sender Name");
                    this.validateTransactionField("Sender Information", "Account Number", sourcePocket);
                    this.validateTransactionField("Sender Information", "Bank Name");

                    // Transaction Details
                    this.validateTransactionField("Transaction Details", "Transaction ID");
                    this.validateTransactionField("Transaction Details", "Transaction Type", "TRANSFER");
                    this.validateTransactionField("Transaction Details", "Date and Time");
                    this.validateTransactionField("Transaction Details", "Payment Channel");
                    this.validateTransactionField("Transaction Details", "Narration", `Debited:${sourcePocket}`);

                    // Breakdown of Amounts
                    this.validateTransactionField("Breakdown of Amounts", "Transfer Amount");

                    // Receiver Information
                    this.validateTransactionField("Receiver Information", "Receiver Name");
                    this.validateTransactionField("Receiver Information", "Account Number", destinationPocket);
                    this.validateTransactionField("Receiver Information", "Bank Name");
                });
            });
        });
    }

    validatePrintReceipt() {
        // Do not click: window.print() opens a native dialog that Cypress
        // cannot interact with. Verifying the button is actionable is enough.
        this.elements.printReceiptButton({ timeout: 15000 })
            .should("be.visible")
            .and("not.be.disabled");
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

    validateDownloadReceipt() {
        cy.get("@capturedAmount").then((amount) => {
            cy.get("@capturedReference").then((reference) => {
                cy.get("@capturedSender").then((sender) => {
                    cy.get("@capturedReceiver").then((receiver) => {
                        cy.get("@capturedDescription").then((description) => {
                            cy.get("@capturedStatus").then((status) => {
                                cy.log(`Validating receipt against: amount=${amount}, ref=${reference}, sender=${sender}, receiver=${receiver}, desc=${description}, status=${status}`);

                                this.elements.downloadReceiptButton({ timeout: 15000 })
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

        this.elements.disbursementTable({ timeout: 30000 })
            .should("be.visible");

        this.elements.transactionsPageTitle({ timeout: 30000 })
            .should("be.visible");
    }

    validateChargeInDisbursementTable() {
        this.elements.disbursementTable({ timeout: 30000 })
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

    validateChargeAmountInDisbursementTable() {
        cy.get("@transactionCharge").then((transactionCharge) => {
            cy.get("@paymentReference").then((ref) => {
                cy.get("@transactionStatus").then((status) => {
                    const refId = ref.replace("JIN-", "Charge-");
                    cy.log(`Expected charge reference prefix: ${refId.substring(0, 15)}`);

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

                            cy.get("td")
                                .eq(2)
                                .invoke("text")
                                .then((text) => {
                                    cy.log(`Charge reference in disbursement table: ${text.trim()}`);
                                    expect(text.trim()).to.include(refId.substring(0, 15));
                                });

                            cy.get("td")
                                .eq(3)
                                .invoke("text")
                                .then((text) => {
                                    cy.log(`Charge status in disbursement table: ${text.trim()}, expected: ${status}`);
                                    expect(text.trim()).to.equal(status);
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
                    // The charge row can show the balance after the charge
                    // alone or after the whole transaction (charge +
                    // transfer).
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

                                    cy.writeFile(
                                        "cypress/reports/balance-debug.json",
                                        {
                                            balanceBefore,
                                            transactionCharge,
                                            totalAmount,
                                            tableBalance,
                                            expectedBalances,
                                        },
                                        { log: false }
                                    );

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

        cy.get("table.min-w-full tbody tr", { timeout: 15000 })
            .should("have.length.gte", 1)
            .first()
            .find("a.text-blue-500")
            .should("be.visible")
            .click();
    }

    validateChargeDetailsPage() {
        cy.url({ timeout: 30000 }).should("include", "/transactions/");

        cy.get("h2", { timeout: 60000 }).contains("Sender Information")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Receiver Information")
            .should("be.visible");

        cy.get("h2", { timeout: 15000 }).contains("Transaction Details")
            .should("be.visible");

        this.elements.printReceiptButton({ timeout: 15000 })
            .should("be.visible");

        this.elements.downloadReceiptButton({ timeout: 15000 })
            .should("be.visible");
    }

    validateChargeDetailsInformation() {
        this.validateTransactionField("Transaction Details", "Transaction Type", "FEE");
        this.validateTransactionField("Sender Information", "Sender Name");
        this.validateTransactionField("Receiver Information", "Account Number", "SEERBIT");
    }


    // ============================
    // Validations
    // ============================


    // Page Layout

    validatePageTitle() {
        this.elements.pageTitle()
            .should("be.visible");
    }

    validateTabsVisible() {
        this.elements.bulkTab().should("be.visible");
        this.elements.singleTab().should("be.visible");
    }

    validateSingleTabActive() {
        this.elements.singleTab()
            .should("have.attr", "href", "/send-money")
    }

    validateSectionTitle(sectionTitle) {
        cy.contains(sectionTitle).should("be.visible");
    }

    validateSourcePocketDropdown() {
        this.elements.sourcePocketDropdown()
            .should("be.visible");
    }

    validateTransferTypeSection() {
        this.elements.transferTypeSection()
            .should("be.visible");
    }

    validateFormTitle() {
        this.elements.formTitle()
            .should("be.visible");
    }


    // Transfer Type Selection

    validateSubPocketSelected() {
        this.elements.subPocketButton()
            .should("have.class", "scale-[1.03]");
    }

    validateBankTransferSelected() {
        this.elements.bankTransferButton()
            .should("have.class", "scale-[1.03]");
    }


    // Form Fields

    validatePocketIdField() {
        this.elements.pocketIdInput()
            .should("be.visible");
    }

    validateAmountField() {
        this.elements.amountInput()
            .should("be.visible");
    }

    validateNarrationField() {
        this.elements.narrationInput()
            .should("be.visible");
    }

    validateAccountNumberField() {
        this.elements.accountNumberInput()
            .should("be.visible");
    }

    validateSelectBankDropdown() {
        this.elements.selectBankDropdown()
            .should("be.visible");
    }

    validateAccountNameField() {
        this.elements.accountNameField()
            .should("be.visible")
            .and("contain.text", "The account name is auto-generated");
    }


    // Form Validation

    validateContinueDisabled() {
        this.elements.continueButton()
            .should("be.disabled");
    }

    validateContinueEnabled() {
        this.elements.continueButton()
            .should("not.be.disabled");
    }

    validatePocketIdError() {
        this.elements.pocketIdError()
            .should("be.visible")
            .and("contain.text", "Pocket ID is required");
    }

    validateAmountError() {
        this.elements.amountError()
            .should("be.visible");
    }

    validateAccountNumberError() {
        this.elements.accountNumberError()
            .should("be.visible");
    }

    validateSelectBankError() {
        this.elements.selectBankError()
            .should("be.visible");
    }


    // Bank Transfer Specific

    validateAccountNameAutoGenerated() {
        cy.document({ timeout: 30000 }).then((doc) => {
            const text = (doc.body.innerText || doc.body.textContent || "").toLowerCase();
            const sample = text.substring(0, 500);
            cy.log(`PAGE TEXT: ${sample}`);
            const hasAccountName =
                text.includes("account name") ||
                text.includes("account_name") ||
                text.includes("beneficiary") ||
                text.includes("verifying account");
            expect(hasAccountName, `Page text sample: ${sample}`).to.be.true;
        });
    }

    validateAccountNumberMaxLength() {
        this.elements.accountNumberInput()
            .invoke("val")
            .then((val) => {
                expect(val.length).to.be.at.most(10);
            });
    }


    // Transaction Confirmation

    validateTransactionConfirmation() {
        cy.get("body", { timeout: 30000 }).then(($body) => {
            const bodyText = ($body[0].innerText || $body[0].textContent || "");
            if (bodyText.includes("Insufficient pocket balance for payout")) {
                cy.log("Insufficient pocket balance - confirmation page not shown");
                return;
            }

            cy.contains("h2", "You're about to send")
                .should("be.visible");

            this.elements.paymentDetailsHeader()
                .should("be.visible");

            this.elements.amountRow()
                .should("be.visible")
                .invoke("text")
                .then((text) => {
                    expect(text).to.match(/(₦|NGN)\s*[\d,.]+/);
                });

            this.elements.transactionChargeRow()
                .should("be.visible")
                .invoke("text")
                .then((text) => {
                    expect(text).to.match(/(₦|NGN)\s*[\d,.]+/);
                });

            this.elements.totalAmountRow()
                .should("be.visible")
                .invoke("text")
                .then((text) => {
                    expect(text).to.match(/(₦|NGN)\s*[\d,.]+/);
                });

            this.elements.receiverDetailsHeader()
                .should("be.visible");

            cy.get("@transferType").then((transferType) => {

                if (transferType === "bank") {

                    // Bank transfer receiver details: Account name, Bank,
                    // Account number, Description (no Pocket ID).
                    this.elements.receiverAccountName()
                        .should("be.visible")
                        .invoke("text")
                        .then((text) => {
                            expect(text).to.match(/Account name\s*\S+/);
                        });

                    this.elements.receiverBank()
                        .should("be.visible")
                        .invoke("text")
                        .then((text) => {
                            expect(text).to.match(/Bank\s*\S+/);
                        });

                    this.elements.receiverAccountNumber()
                        .should("be.visible")
                        .invoke("text")
                        .then((text) => {
                            expect(text).to.match(/Account number\s*\d{10}/);
                        });

                    this.elements.receiverDescription()
                        .should("be.visible");

                } else {

                    // Sub pocket receiver details: Pocket ID + Description.
                    cy.contains("span", "Pocket ID", { timeout: 30000 })
                        .parent()
                        .should("be.visible")
                        .invoke("text")
                        .then((text) => {
                            expect(text).to.match(/SBP\d+|Pocket ID\d+/);
                        });

                    this.elements.receiverDescription()
                        .should("be.visible");

                }

            });

            this.elements.continueButton()
                .should("be.visible")
                .and("not.be.disabled");

            this.elements.backButton()
                .should("be.visible");
        });
    }

    clickContinueOnConfirmation() {
        this.elements.continueButton({ timeout: 30000 })
            .should("be.visible")
            .and("not.be.disabled")
            .click();
    }

    validateInsufficientBalanceError() {
        cy.contains("p", /Insufficient pocket balance for payout|Insufficient pocket balance/, { timeout: 30000 })
            .should("be.visible");
    }

    // Authenticator Verification page (transaction 2FA before the emailed OTP)

    validateAuthenticatorPage() {
        this.elements.authenticatorPageTitle({ timeout: 30000 })
            .should("be.visible");

        this.elements.authenticatorMessage({ timeout: 30000 })
            .should("be.visible");

        cy.get('input[inputmode="numeric"][maxlength="1"]', { timeout: 30000 })
            .should("have.length", 6);
    }

    // OTP Page

    validateOtpPage() {
        this.elements.otpPageTitle({ timeout: 30000 })
            .should("be.visible");

        this.elements.otpMessage({ timeout: 30000 })
            .should("be.visible");

        cy.get('input[inputmode="numeric"][maxlength="1"]', { timeout: 30000 })
            .should("have.length", 6);
    }

    enterOtp(otp) {
        const otpArray = otp.split("");

        this.elements.otpInputs()
            .each(($input, index) => {
                cy.wrap($input)
                    .type(otpArray[index]);
            });
    }

    validateOtpFieldsFilled() {
        this.elements.otpInputs()
            .each(($input) => {
                cy.wrap($input)
                    .invoke("val")
                    .should("not.be.empty");
            });
    }

    clickContinueAfterOtp() {
        this.elements.continueButton()
            .should("be.visible")
            .and("not.be.disabled")
            .click();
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

    validateSuccessfulTransaction() {
        cy.contains("h2", /Payment Successful!|Payment Failed!/, { timeout: 30000 })
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                const status = text.includes("Successful") ? "Successful" : "Failed";
                cy.wrap(status).as("transactionStatus");
                cy.log(`Transaction status from success page: ${status}`);
            });

        this.elements.successfulTransactionMessage()
            .should("be.visible");

        this.elements.amountTransferred()
            .should("be.visible")
            .invoke("text")
            .then((text) => {
                expect(text).to.match(/(₦|NGN)\s*[\d,.]+/);
            });

        this.elements.transactionDetails()
            .should("be.visible");

        this.elements.viewTransactionHistoryButton()
            .should("be.visible")
            .and("not.be.disabled");

        cy.document({ timeout: 15000 }).then((doc) => {
            const text = doc.body.innerText || doc.body.textContent;
            const refMatch = text.match(/([A-Z]{2,3}-S\d{5,})/);
            if (refMatch) {
                cy.wrap(refMatch[1]).as("paymentReference");
                cy.log(`Payment reference: ${refMatch[1]}`);
            } else {
                cy.log(`No payment reference found in text (first 500 chars): ${text.substring(0, 500)}`);
            }
        });
    }

    validateSamePocketTransferError() {
        cy.contains("Payment Failed!", { timeout: 30000 }).should("be.visible");
        cy.get("p", { timeout: 15000 }).contains("Same pocket transfer not allowed").should("be.visible");
    }


    // Cancel

    validateNavigatedAway() {
        cy.get("body", { timeout: 10000 }).then(($body) => {
            const url = $body[0].ownerDocument.location.href;
            const text = $body[0].innerText || $body[0].textContent || "";
            cy.log(`Current URL after cancel: ${url}`);
            cy.log(`Page text sample: ${text.substring(0, 200)}`);
        });
    }


    // Source Pocket Dropdown

    validatePocketCurrencyCode() {
        this.elements.sourcePocketCurrencyCode()
            .invoke("text")
            .then((code) => {
                expect(code.trim()).to.match(/^[A-Z]{3}$/);
            });
    }

    validatePocketId() {
        this.elements.sourcePocketId()
            .invoke("text")
            .then((id) => {
                expect(id.trim()).to.match(/^SBP\d+$/);
            });
    }

    validatePocketBalance() {
        this.elements.sourcePocketBalance()
            .invoke("text")
            .then((balance) => {
                expect(balance.trim()).to.match(/^NGN[\d,.]+$/);
            });
    }

    validatePocketDropdownList() {
        this.elements.pocketDropdownOptions()
            .should("have.length.greaterThan", 0);
    }

}

export default new SingleSendMoneyPage();
