@regression @fullSuite @transactionFunding
Feature: Primary Pocket Funding Transactions

    Background:
        Given I am logged into the Primary Pocket Dashboard
        And I navigate to the Funding Transactions page

@transactionFunding1
Scenario: Validate Funding Transactions page
    Then I should see the Funding Transactions page

@transactionFunding2
Scenario Outline: Search transaction by Pocket ID "<pocketId>"
    When I search using a Pocket ID "<pocketId>"
    Then I should see "<result>" for Pocket ID "<pocketId>"

Examples:
    | pocketId     | result                    |
    | {{fundedPocketId}}   | matching transactions     |
    | {{primaryPocketId}}   | matching transactions     |
    | {{secondaryPocketId}}   | matching transactions     |
    | {{invalidPocketId}}   | no transactions           |

@transactionFunding3
Scenario: Search transactions funding by an existing payment reference
    When I search using an existing payment reference
    Then only transactions matching the payment reference should be displayed

@transactionFunding3b
Scenario: Search transactions funding by a non-existent payment reference
    When I search using a payment reference "{{invalidReference}}"
    Then I should see transactions funding matching payment reference "{{invalidReference}}"

@transactionFunding4   
Scenario Outline: Filter transactions by Date Range "<dateRange>"
    When I filter transactions using "<dateRange>" date range
    Then only transactions within the selected "<dateRange>" range should be displayed

Examples:
| dateRange |
| No Filter |
| Last 1 Day |
| Last 7 Days |
| Last 1 Month |
| Future Date |

@transactionFunding5
Scenario: Validate payment reference copy
    Then I should be able to copy the payment reference

@transactionFunding6    
Scenario: Export Funding Transactions
    When I export funding transactions
    Then the transactions export should start successfully