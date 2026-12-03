@regression @fullSuite @transactionDisbursement
Feature: Primary Pocket Disbursement Transactions

    Background:
        Given I am logged into the Primary Pocket Dashboard
        And I navigate to the Disbursement Transactions page

@transactionDisbursement1
Scenario: Validate Disbursement Transactions page
    Then I should see the Disbursement Transactions page

@transactionDisbursement2
Scenario Outline: Search transaction by Pocket ID "<pocketId>"
    When I search using a Pocket ID "<pocketId>"
    Then I should see "<result>" for Pocket ID "<pocketId>"

Examples:
    | pocketId     | result                    |
    | {{fundedPocketId}}   | matching transactions     |
    | {{primaryPocketId}}   | matching transactions     |
    | {{secondaryPocketId}}   | matching transactions     |
    | {{invalidPocketId}}   | no transactions           |

@transactionDisbursement30
Scenario: Search disbursement by an existing payment reference
    When I search using an existing disbursement reference
    Then only disbursement transactions matching the reference should be displayed

@transactionDisbursement30b
Scenario: Search disbursement by a non-existent payment reference
    When I search using a payment reference "{{invalidReference}}"
    Then I should see disbursement matching payment reference "{{invalidReference}}"

@transactionDisbursement3
Scenario: Filter transactions by Payment Reference
    When I filter disbursement transactions using a payment reference
    Then only Disbursement transactions matching the payment reference should be displayed

@transactionDisbursement4
Scenario Outline: Filter transactions by Date Range "<dateRange>"
    When I filter disbursement transactions using "<dateRange>" date range
    Then only Disbursement transactions within the selected "<dateRange>" range should be displayed

Examples:
| dateRange |
| No Filter |
| Last 1 Day |
| Last 7 Days |
| Last 1 Month |
| Future Date |

@transactionDisbursement5
Scenario: Validate payment reference copy
    Then I should be able to copy the payment reference

@transactionDisbursement6
Scenario: Export disbursement Transactions
    When I export disbursement transactions
    Then the disbursement transactions export should start successfully
