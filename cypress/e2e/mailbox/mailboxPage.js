// Mailbox access via Microsoft Graph (cy.task runs in the Node process, so no
// browser navigation is needed and the app page is never left). Credentials are
// kept in the environment (MAIL_USERNAME / MAIL_PASSWORD / MAIL_CLIENT_ID),
// never in test code.
class MailboxPage {

    fetchLatestOtp(term, timeout = 120000) {
        // Fetch immediately; the mailbox is polled only until `timeout`. The
        // cy.task timeout is slightly longer so the task can report its real
        // result (or its own "no OTP email found" error) instead of being cut
        // off at the same instant.
        return cy.task(
            "fetchLatestOtp",
            { term, timeout },
            { timeout: timeout + 30000 }
        );
    }

}

export default new MailboxPage();
