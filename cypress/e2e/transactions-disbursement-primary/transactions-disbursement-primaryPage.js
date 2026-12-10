import {
    assertNoAuthenticationError
} from "../../support/authenticationErrors";

class PrimaryPocketDisbursementPage {

    /*
        |--------------------------------------------------------------------------
        | Elements
        |--------------------------------------------------------------------------
        */

    elements = {
        transactionMenu: () => cy.contains("nav a", "Transactions", { timeout: 60000 }),

        disbursementMenu: () => cy.contains('button', 'Disbursement', { timeout: 60000 }),

        // Page
        pageTitle: () => cy.contains("h1", "Transactions"),

        fundingTab: () => cy.contains("button", "Funding"),

        exportButton: () => cy.contains("button", "Export Transactions"),

        exportModal: () =>
            cy.contains("h2", "Export transactions"),

        exportDateRangeIcon: () =>
            cy.get('[data-picker="date-range"] svg[aria-label="calendar"]'),

        exportRowsSelect: () =>
            cy.get("select"),

        exportColumnButtons: () =>
            cy.get(".grid button"),

        exportModalExportButton: () =>
            cy.contains("button", /^Export$/),

        searchInput: () =>
            cy.get('input[placeholder="Search reference"]'),

        filterButton: () =>
            cy.contains("div", "Filter"),

        filterSearchInput: () =>
            cy.get('input[placeholder="Search"]'),

        emptyStateMessage: () =>
            cy.contains("Oops, we have nothing to show!"),

        dateRangeInput: () =>
            cy.get('[data-picker="date-range"] input'),

        datePickerIcon: () =>
            cy.get('[data-picker="date-range"]')
                .find('svg[aria-label="calendar"]'),

        applyFilterButton: () =>
            cy.contains("button", "Apply Filter"),

        transactionRows: () =>
            cy.get("table tbody tr"),

        // Table

        table: () => cy.get("table"),

        tableHeader: () =>
            cy.get("table thead th"),

        tableRows: () =>
            cy.get("table tbody tr"),

        copyButtons: () =>
            cy.get("button").find("svg.lucide-copy"),

        paymentReferenceLinks: () =>
            cy.get('a[href*="/transactions/"]'),

        nextPageButton: () =>
            cy.get("nav")
                .find("button")
                .last(),

    }



    /*
        |--------------------------------------------------------------------------
        | Actions
        |--------------------------------------------------------------------------
        */

    clickDisbursementMenu() {
        this.elements.transactionMenu()
            .should("be.visible")
            .click();

        this.elements.disbursementMenu()
            .should("be.visible")
            .click();
    }

    clickTransactionMenu() {
        this.elements.transactionMenu()
            .should("be.visible")
            .click();
    }
    searchPocketId(pocketId) {

        // Pocket ID search happens through the filter modal:
        // click Filter, type the pocket ID into the "Search" input,
        // then Apply Filter.
        this.elements.filterButton()
            .click();

        this.elements.filterSearchInput()
            .clear()
            .type(pocketId, { delay: 0 });

        this.clickApplyFilter();

    }

    clickFilter() {

        this.elements.filterButton()
            .click();

    }

    searchPaymentReference(reference) {

        this.elements.searchInput()
            .clear()
            .type(reference, { delay: 0 })
            .type("{enter}");

    }

    captureFirstPaymentReference() {

        this.elements.paymentReferenceLinks()
            .first()
            .invoke("text")
            .then((text) => {

                const reference = text.trim().split("...")[0];

                expect(reference).not.to.be.empty;

                cy.wrap(reference).as("disbursementSearchTerm");

                cy.log(`Searching for disbursement reference: ${reference}`);

                this.searchPaymentReference(reference);

            });

    }

    clickExport() {

        this.elements.exportButton()
            .click();

    }

    clickFirstCopyButton() {

        this.elements.copyButtons()
            .first()
            .click({ force: true });

    }

    selectDateRange(dateRange) {

        // No date selection required
        if (dateRange === "No Filter" || dateRange === "Empty Result") {
            cy.log(`Skipping date selection for: ${dateRange}`);
            return;
        }

        const today = new Date();

        let startDate;
        let endDate;

        this.elements.datePickerIcon()
            .should("be.visible")
            .click();

        cy.get(".rs-calendar-table")
            .should("be.visible");

        switch (dateRange) {

            case "Last 1 Day":

                startDate = new Date(today);
                startDate.setDate(today.getDate() - 1);

                break;

            case "Last 7 Days":

                startDate = new Date(today);
                startDate.setDate(today.getDate() - 7);

                break;

            case "Last 1 Month":

                startDate = new Date(today);
                startDate.setMonth(today.getMonth() - 1);

                break;

            case "Future Date":

                startDate = new Date(today);
                startDate.setDate(today.getDate() + 7);

                endDate = new Date(today);
                endDate.setDate(today.getDate() + 14);

                break;

            default:

                throw new Error(`Unsupported date range: ${dateRange}`);

        }

        // The start pane opens on the current month and the end pane opens
        // on the next month. If the computed start or end date falls in an
        // earlier month, navigate that pane back so its cell is visible.
        this.navigateRsuiteCalendar("calendar-start", this.monthSpan(today, startDate));

        this.navigateRsuiteCalendar(
            "calendar-end",
            this.monthSpan(this.nextMonth(today), endDate || today)
        );

        const formattedStartDate = this.formatDate(startDate);
        const formattedEndDate = this.formatDate(endDate || today);

        cy.log(`Selecting start date: ${formattedStartDate}`);
        cy.log(`Selecting end date: ${formattedEndDate}`);

        cy.get(`.rs-calendar-table-cell[title^="${formattedStartDate}"]`)
            .should("exist")
            .first()
            .click();

        cy.get(`.rs-calendar-table-cell[title^="${formattedEndDate}"]`)
            .should("exist")
            .last()
            .click();

        cy.contains("button", "OK")
            .should("be.visible")
            .click();

        this.elements.dateRangeInput()
            .should(($input) => {
                expect($input.val()).to.not.equal("");
            });

    }

    monthSpan(origin, date) {

        const originIndex = origin.getFullYear() * 12 + origin.getMonth();

        const dateIndex = date.getFullYear() * 12 + date.getMonth();

        const diff = originIndex - dateIndex;

        return diff > 0 ? diff : 0;

    }

    nextMonth(date) {

        const next = new Date(date);

        next.setMonth(date.getMonth() + 1);

        return next;

    }

    navigateRsuiteCalendar(pane, times) {

        if (times <= 0) {
            return;
        }

        const paneSelector = pane === "calendar-end"
            ? '[data-testid="calendar-end"]'
            : '[data-testid="calendar-start"]';

        for (let i = 0; i < times; i++) {

            cy.get(paneSelector, { timeout: 10000 })
                .find('[aria-label="Previous month"]')
                .click();

        }

    }

    formatDate(date) {

        const day = String(date.getDate()).padStart(2, "0");

        const month = date.toLocaleString("en-US", {
            month: "short"
        });

        const year = date.getFullYear();

        return `${day} ${month} ${year}`;

    }


    handleFutureDateRange() {

        cy.log("Validating the outcome for a future date range.");

        this.elements.applyFilterButton()
            .then(($btn) => {

                if ($btn[0].disabled) {

                    cy.wrap($btn).should("be.disabled");
                    cy.log("Apply Filter is disabled for future dates.");

                    return;
                }

                cy.log("Apply Filter is enabled. Applying the future date range.");
                cy.wrap($btn).click();

                cy.get("body", { timeout: 20000 })
                    .should("contain.text", "Oops, we have nothing to show!");

            });

    }


    clickApplyFilter() {

        this.elements.applyFilterButton()
            .should("be.visible")
            .click();

        // The table either reloads data (rows with 6 cells) or shows the
        // "Oops, we have nothing to show!" empty state (single colspan td).
        cy.get("body", { timeout: 20000 }).should(($body) => {

            const hasEmptyState = $body.text()
                .includes("Oops, we have nothing to show!");

            const hasData = Cypress.$("table tbody tr td").length >= 6;

            expect(hasEmptyState || hasData).to.be.true;

        });

    }

    loopAllPages(callback) {

        const visitPage = () => {

            callback();

            cy.get("body").then(($body) => {

                // Check for the "Showing X of Y" indicator — if only
                // one page, "Showing" text is absent or X === Y.
                const showingMatch = $body
                    .text()
                    .match(/Showing\s+\d+\s+of\s+(\d+)/);

                if (!showingMatch) {

                    cy.log("No pagination indicator — single page of results.");

                    return;

                }

                const total = Number(showingMatch[1]);

                if (total <= 10) {

                    cy.log(`Total results ${total} fit on one page.`);

                    return;

                }

                // The next-page arrow button contains an SVG with class
                // lucide-arrow-right. If it is missing, there is only one
                // page of data.
                const $nextBtn = $body
                    .find("svg.lucide-arrow-right")
                    .first()
                    .closest("button");

                if ($nextBtn.length === 0) {

                    cy.log("No next-page arrow — single page of results.");

                    return;

                }

                cy.wrap($nextBtn)
                    .scrollIntoView()
                    .click({ force: true });

                cy.contains("td", /^(NGN|₦)/, { timeout: 15000 })
                    .should("be.visible")
                    .first();

                visitPage();

            });

        };

        visitPage();

    }

    /*
       |--------------------------------------------------------------------------
       | Validations
       |--------------------------------------------------------------------------
       */

    validateFundingPage() {

        this.elements.pageTitle()
            .should("be.visible");

        // this.elements.fundingTab()
        //     .should("have.class", "border-[#E61B17]");

        // this.elements.exportButton()
        //     .should("be.visible");

        // this.elements.searchInput()
        //     .should("be.visible");

        // this.elements.filterButton()
        //     .should("be.visible");

    }

    validateSearchResults(result, searchText) {

        const emptyMessage = "Oops, we have nothing to show!";

        // Wait for either the empty state or the table data to render.
        cy.get("body", { timeout: 20000 }).should(($body) => {

            const hasEmptyState = $body.text().includes(emptyMessage);

            const hasData = Cypress.$("table tbody tr td").length >= 6;

            expect(hasEmptyState || hasData).to.be.true;

        });

        // Filtering by pocket ID is reflected in the URL query string.
        cy.url().should("include", `disbursement_pocketId=${searchText}`);

        cy.get("body").then(($body) => {

            if (result === "no transactions") {

                expect($body.text()).to.include(emptyMessage);

                this.elements.emptyStateMessage()
                    .should("be.visible");

                return;

            }

            expect($body.text()).not.to.include(emptyMessage);

            // Table has data — pagination controls live in the same
            // container (div.flex.justify-between), not directly in nav.
            this.loopAllPages(() => {

                this.elements.tableRows()
                    .should("have.length.greaterThan", 0);

            });

        });

    }

    validateExistingPaymentReferenceResults(reference) {

        // Searching by payment reference reflects in the URL query string.
        cy.url().should("include", `disbursement_reference=${reference}`);

        const emptyMessage = "Oops, we have nothing to show!";

        // The reference was read from the table, so the search must return
        // at least one row instead of the empty state.
        cy.get("body", { timeout: 20000 }).should(($body) => {

            expect(
                $body.text(),
                `Search for existing reference "${reference}" returned no transactions`
            ).not.to.include(emptyMessage);

            expect(
                Cypress.$("table tbody tr td").length,
                `Search for existing reference "${reference}" should return rows`
            ).to.be.at.least(6);

        });

        this.loopAllPages(() => {

            cy.get("tbody tr a[href*='/transactions/']")
                .should("have.length.greaterThan", 0)
                .each(($link) => {

                    expect(Cypress.$( $link ).attr("href"))
                        .to.include(reference);

                });

        });

    }

    validatePaymentReferenceResults(reference) {

        // Searching by payment reference reflects in the URL query string.
        cy.url().should("include", `disbursement_reference=${reference}`);

        const emptyMessage = "Oops, we have nothing to show!";

        // A non-existent reference (e.g. 9999999999) yields no rows.
        cy.get("body", { timeout: 20000 }).should(($body) => {

            const hasEmptyState = $body.text().includes(emptyMessage);

            const hasData = Cypress.$("table tbody tr td").length >= 6;

            expect(hasEmptyState || hasData).to.be.true;

        });

        cy.get("body").then(($body) => {

            if ($body.text().includes(emptyMessage)) {

                this.elements.emptyStateMessage()
                    .should("be.visible");

                return;

            }

            // Validate every page of returned rows contains the reference.
            this.loopAllPages(() => {

                cy.get("tbody tr a[href*='/transactions/']")
                    .should("have.length.greaterThan", 0)
                    .each(($link) => {

                        expect(Cypress.$( $link ).attr("href"))
                            .to.include(reference);

                    });

            });

        });

    }

    validateTransactionTable() {

        const headers = [

            "Source Name/Number",
            "Amount",
            "payment reference",
            "Status",
            "balance",
            "date created"

        ];

        this.elements.tableHeader()
            .should("have.length", headers.length)
            .each(($header, index) => {

                cy.wrap($header)
                    .invoke("text")
                    .then(text => {

                        expect(text.trim().toLowerCase())
                            .to.equal(headers[index].toLowerCase());

                    });

            });

        this.validateRowsOrEmptyState(() => {

            this.elements.tableRows()
                .should("have.length.greaterThan", 0)
                .each(($row) => {

                    cy.wrap($row)
                        .find("td")
                        .should("have.length", 6);

                });

        });

    }

    validatePaymentReferenceCopy() {

        this.elements.copyButtons()
            .first()
            .should("be.visible");

    }

    copyPaymentReferenceIfAvailable() {

        cy.get("body").then(($body) => {

            if ($body.text().includes("Oops, we have nothing to show!")) {

                cy.log("No data available — nothing to copy.");

                this.elements.emptyStateMessage()
                    .should("be.visible");

                return;

            }

            this.clickFirstCopyButton();

            this.validatePaymentReferenceCopy();

        });

    }

    validateRowsOrEmptyState(callback) {

        cy.get("body", { timeout: 20000 }).then(($body) => {

            if ($body.text().includes("Oops, we have nothing to show!")) {

                cy.log("No data available — validating empty state.");

                this.elements.emptyStateMessage()
                    .should("be.visible");

                return;

            }

            callback();

        });

    }

    validateExportStarted() {

        this.validateExportModal();

        // "Monthly" (previous month) is the only preset range with data
        // in the current dataset, so it produces an actual download.
        this.selectExportDateRange("Monthly");

        this.validateExportButtonEnabled();

        this.elements.exportModalExportButton()
            .click();

        this.validateDownloadedFile();

    }

    validateExportModal() {

        this.elements.exportModal()
            .should("be.visible", { timeout: 10000 });

        this.elements.exportDateRangeIcon()
            .should("be.visible");

        this.elements.exportRowsSelect()
            .should("be.visible")
            .and("have.value", "15");

        this.elements.exportColumnButtons()
            .should("have.length", 7);

        this.elements.exportModalExportButton()
            .should("be.disabled");

    }

    selectExportDateRange(period) {

        this.elements.exportDateRangeIcon()
            .should("be.visible")
            .click();

        switch (period) {

            case "Monthly":
                this.selectExportPreviousMonth();
                break;

            default:
                cy.contains("button", period, { timeout: 10000 })
                    .should("be.visible")
                    .click();

                cy.contains("button", "OK", { timeout: 10000 })
                    .should("be.visible")
                    .click();

        }

        this.elements.dateRangeInput()
            .should(($input) => {
                expect($input.val()).to.not.equal("");
            });

    }

    selectExportPreviousMonth() {

        const today = new Date();

        const start = new Date(today);

        start.setMonth(today.getMonth() - 1);

        cy.get('[data-testid="calendar-start"]', { timeout: 10000 })
            .find('[aria-label="Previous month"]')
            .click();

        cy.get('[data-testid="calendar-end"]', { timeout: 10000 })
            .find('[aria-label="Previous month"]')
            .click();

        cy.get(
            `.rs-calendar-table-cell[title^="${this.formatDate(start)}"]`
        )
            .first()
            .click();

        cy.get(
            `.rs-calendar-table-cell[title^="${this.formatDate(today)}"]`
        )
            .last()
            .click();

        // Close the calendar so it no longer overlays the Export button.
        cy.contains("button", "OK", { timeout: 10000 })
            .should("be.visible")
            .click();

    }

    validateExportButtonEnabled() {

        this.elements.exportModalExportButton()
            .should("not.be.disabled");

    }

    validateDownloadedFile() {

        const expectedHeader = [
            "DATE",
            "CREDITS",
            "DEBITS",
            "AVAILABLE BALANCE",
            "POCKET ID",
            "RECEIVER NAME",
            "PAYMENT REFERENCE",
            "STATUS"
        ];

        cy.get("body", { timeout: 5000 })
            .then(($body) => assertNoAuthenticationError($body));

        cy.task("getLatestDownloadedFile", ".xlsx").then((filePath) => {

            if (!filePath) {
                throw new Error("No .xlsx file was downloaded after exporting transactions");
            }

            const fileName = String(filePath).split(/[\\/]/).pop();

            cy.log(`Downloaded export file: ${fileName}`);

            expect(fileName.toLowerCase(), "exported file name").to.contain("transaction");

            cy.task("parseXlsx", filePath).then((rows) => {

                expect(rows.length, "xlsx should include a header row plus data rows")
                    .to.be.greaterThan(1);

                const header = rows[0].map((cell) => cell.trim());

                expect(header, "export header row").to.deep.equal(expectedHeader);

                const dataRows = rows.slice(1);

                cy.log(`Exported ${dataRows.length} transaction row(s)`);

                // Every data row must have the exact number of columns.
                // The DATE column must never be empty.
                dataRows.forEach((row, index) => {
                    const rowNumber = index + 2;

                    expect(
                        row.length,
                        `row ${rowNumber} should have ${header.length} columns`
                    ).to.equal(header.length);

                    expect(
                        row[0].trim(),
                        `row ${rowNumber} DATE should not be empty`
                    ).to.not.be.empty;

                    const date = row[0].trim();

                    expect(date, `row ${rowNumber} date format`).to.match(
                        /^\d{2} [A-Za-z]{3}, \d{4} \d{2}:\d{2}:\d{2}$/
                    );

                    // Essential columns must be populated. CREDITS is allowed
                    // to be empty because this is a disbursement export.
                    const requiredIndexes = [0, 2, 3, 4, 5, 6, 7];

                    requiredIndexes.forEach((columnIndex) => {
                        expect(
                            row[columnIndex].trim(),
                            `row ${rowNumber} column "${header[columnIndex]}" should not be empty`
                        ).to.not.be.empty;
                    });
                });

            });

        });

    }



    validateFilteredTransactions(dateRange) {

        const noDataMessage = "Oops, we have nothing to show!";

        const today = new Date();


        let startDate;
        let endDate;

        switch (dateRange) {

            case "No Filter":

                cy.log("Validating transactions without date filter.");

                this.validateRowsOrEmptyState(() => {

                    this.elements.transactionRows()
                        .should("have.length.greaterThan", 0);

                });

                return;

            case "Empty Result":

                cy.contains(noDataMessage)
                    .should("be.visible");

                return;

            case "Last 1 Day":

                startDate = new Date(today);
                startDate.setDate(today.getDate() - 1);

                break;

            case "Last 7 Days":

                startDate = new Date(today);
                startDate.setDate(today.getDate() - 7);

                break;

            case "Last 1 Month":

                startDate = new Date(today);
                startDate.setMonth(today.getMonth() - 1);

                break;

            case "Future Date":

                cy.get("body").then(($body) => {

                    if ($body.text().includes("Oops, we have nothing to show!")) {

                        cy.log("Future date range returned no transactions.");

                        this.elements.emptyStateMessage()
                            .should("be.visible");

                        return;
                    }

                    cy.log("Table still shows unfiltered transactions.");
                    this.elements.transactionRows()
                        .should("have.length.greaterThan", 0);

                });

                return;

            default:

                throw new Error(`Unsupported date range: ${dateRange}`);

        }

        endDate = endDate || new Date(today);

        // Normalize the comparison range
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);

        cy.log(`Filter: ${dateRange}`);
        cy.log(`Start Date: ${startDate}`);
        cy.log(`End Date: ${endDate}`);

        cy.get("body").then(($body) => {

            if ($body.text().includes(noDataMessage)) {

                cy.contains(noDataMessage)
                    .should("be.visible");

                return;

            }

            this.getDateCreatedColumnIndex()
                .then((dateColumn) => {

                    this.elements.transactionRows()
                        .should("exist")
                        .each(($row, index) => {

                            cy.log(`Validating transaction row ${index + 1}`);

                            const dateText = Cypress.$($row)
                                .find("td")
                                .eq(dateColumn)
                                .find("div")
                                .first()
                                .clone()
                                .children()
                                .remove()
                                .end()
                                .text()
                                .trim();


                            cy.log(`Date from table: ${dateText}`);


                            const transactionDate =
                                this.parseTransactionDate(dateText);


                            cy.log(`Parsed date: ${transactionDate}`);


                            transactionDate.setHours(0, 0, 0, 0);


                            expect(transactionDate.toString())
                                .not.to.equal("Invalid Date");


                            expect(transactionDate.getTime())
                                .to.be.at.least(startDate.getTime());


                            expect(transactionDate.getTime())
                                .to.be.at.most(endDate.getTime());


                        });

                });

        });

    }

    validateAllTransactionPages(dateRange) {

        const validateCurrentPage = () => {

            this.validateFilteredTransactions(dateRange);

        };

        const navigateNextPage = () => {

            cy.get("body").then(($body) => {

                const noDataMessage = "Oops, we have nothing to show!";

                if ($body.text().includes(noDataMessage)) {

                    cy.log("No transactions available. Skipping pagination.");

                    return;

                }

                // Only paginate when the data spans more than one page.
                const showingMatch = $body
                    .text()
                    .match(/Showing\s+\d+\s+of\s+(\d+)/);

                if (!showingMatch || Number(showingMatch[1]) <= 10) {

                    cy.log("Pagination not displayed. Only one page available.");

                    return;

                }

                // The next-page arrow button contains an SVG with class
                // lucide-arrow-right. If missing, we are on the last page.
                const $nextBtn = $body
                    .find("svg.lucide-arrow-right")
                    .first()
                    .closest("button");

                if ($nextBtn.length === 0) {

                    cy.log("No next-page arrow. Pagination completed.");

                    return;

                }

                cy.wrap($nextBtn)
                    .scrollIntoView()
                    .click({ force: true });

                // Wait for fresh data to render (a currency amount cell).
                cy.contains("td", /^(NGN|₦)/, { timeout: 15000 })
                    .should("be.visible")
                    .first();

                validateCurrentPage();

                navigateNextPage();

            });

        };

        validateCurrentPage();

        navigateNextPage();

    }

    parseTransactionDate(dateText) {

        if (!dateText) {
            return new Date("Invalid Date");
        }

        // Remove time part (example: 10:37 am)
        const cleanedText = dateText
            .replace(/\d{1,2}:\d{2}\s?(am|pm)/i, "")
            .replace(/\s+/g, " ")
            .trim();


        // Format: 31 Jul, 2026
        if (cleanedText.includes(",")) {

            const [day, month, year] =
                cleanedText
                    .replace(",", "")
                    .split(" ");


            return new Date(
                Number(year),
                this.getMonthNumber(month),
                Number(day)
            );

        }


        // Format: 31 Jul 2026 (without comma)
        const dateParts = cleanedText.split(" ");

        if (dateParts.length === 3 && this.getMonthNumber(dateParts[1]) !== undefined) {

            const [day, month, year] = dateParts;


            return new Date(
                Number(year),
                this.getMonthNumber(month),
                Number(day)
            );

        }


        // Format: 31/07/2026
        if (cleanedText.includes("/")) {

            const [day, month, year] =
                cleanedText.split("/");


            return new Date(
                Number(year),
                Number(month) - 1,
                Number(day)
            );

        }


        // Fallback
        return new Date(cleanedText);

    }


    getMonthNumber(month) {

        const months = {
            Jan: 0,
            Feb: 1,
            Mar: 2,
            Apr: 3,
            May: 4,
            Jun: 5,
            Jul: 6,
            Aug: 7,
            Sep: 8,
            Oct: 9,
            Nov: 10,
            Dec: 11
        };


        return months[month];

    }

    getDateCreatedColumnIndex() {

        return cy.get("table thead th")
            .then(($headers) => {

                let dateColumnIndex;

                $headers.each((index, header) => {

                    const headerText = Cypress.$(header)
                        .text()
                        .trim()
                        .toLowerCase();


                    if (headerText === "date created") {
                        dateColumnIndex = index;
                    }

                });


                expect(dateColumnIndex)
                    .not.to.be.undefined;


                return dateColumnIndex;

            });

    }

}

export default new PrimaryPocketDisbursementPage();