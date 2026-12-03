@regression @fullSuite @accountsPrimaryPocket

Feature: Primary Pocket Accounts Page

  Background:
    Given I am logged into the Primary Pocket Dashboard
    And I navigate to the Accounts page

  @accountsPrimaryPocket1
  Scenario: Verify the Accounts page structure and section headers
    Then I should see the PRIMARY POCKET label
    And I should see the Accounts sidebar menu is active
    And I should see the Pocket balance card
    And I should see the Total Subpocket balance card
    And I should see the Total Subpockets card
    And I should see the Funding Accounts section header
    And I should see the All Subpockets section header

  @accountsPrimaryPocket2
  Scenario: Verify the primary pocket switcher dropdown lists all primary pockets
    When I open the primary pocket switcher
    Then I should see a list of primary pockets with their currency
    And each primary pocket should have a valid SBP ID and currency code

  @accountsPrimaryPocket3
  Scenario Outline: Switch primary pocket "<pocketId>" and validate the dashboard updates
    Given I open the primary pocket switcher
    When I select the primary pocket "<pocketId>"
    Then the selected primary pocket should be "<pocketId>"
    And the dashboard should reflect the selected primary pocket "<pocketId>" with currency "<currency>"
    And the Funding Accounts section should show the funding account "<fundingAccount>" and bank "<fundingBank>"
    And the Subpocket table should show data or the empty state

    Examples:
      | pocketId   | currency | fundingAccount | fundingBank |
      | {{validationPocketId}} | NGN      | 6207068634     | 9PSB        |
      | {{usdPocketId}} | USD      | EMPTY          | EMPTY       |
      | {{xofPocketId1}} | XOF      | EMPTY          | EMPTY       |
      | {{xofPocketId2}} | XOF      | EMPTY          | EMPTY       |
      | {{ghsPocketId}} | GHS      | EMPTY          | EMPTY       |
      | {{xofPocketId3}} | XOF      | EMPTY          | EMPTY       |
      | {{xafPocketId}} | XAF      | EMPTY          | EMPTY       |
      | {{xofPocketId4}} | XOF      | EMPTY          | EMPTY       |
      | {{secondaryPocketId}} | NGN      | 7750187620     | WEMA        |
      | {{primaryPocketId}} | NGN      | 4565882902     | FIDELITY    |
      | {{fundedPocketId}} | NGN      | EMPTY          | EMPTY       |

  @accountsPrimaryPocket4
  Scenario: Validate the balance and subpocket summary cards
    Then I should see the balance summary cards contain the correct currency format

  @accountsPrimaryPocket5
  Scenario: Validate the Funding Accounts section reflects the selected primary pocket
    Then the Funding Accounts section should show account details or an empty state

  @accountsPrimaryPocket6
  Scenario: Validate the All Subpockets table headers
    Then I should see the Subpocket table headers
    And the Subpocket table should display the correct headers

  @accountsPrimaryPocket7
  Scenario Outline: Search for sub pocket ID "<subpocketId>" (has data: "<hasResult>")
    Given I am on the Accounts page
    When I search for a Subpocket ID "<subpocketId>"
    Then the search result for "<subpocketId>" should have data "<hasResult>"

    Examples:
      | subpocketId   | hasResult |
      | {{searchedSubPocketId}}    | true      |
      | {{destinationSubPocketId}}    | true      |
      | {{nonPocketSearchTerm}}   | false     |
      | {{invalidSubPocketId}}    | false     |

  @accountsPrimaryPocket9
  Scenario Outline: Create a sub pocket for primary pocket "<pocketId>"
    Given I open the primary pocket switcher
    When I select the primary pocket "<pocketId>"
    Then the selected primary pocket should be "<pocketId>"
    And the business header should show the business name and PRIMARY POCKET
    When I click the Create a Subpocket button
    Then I should see the create sub pocket form
    When I fill the create sub pocket form with random data
    Then the sub pocket should be created successfully
    And I filter sub pockets by the created email to validate the sub pocket exists

    Examples:
      | pocketId   |
      | {{secondaryPocketId}} |
      | {{validationPocketId}} |
      | {{fundedPocketId}} |
      | {{primaryPocketId}} |

  @accountsPrimaryPocket10
  Scenario: Filter sub pockets by email address and date range
    Given I am on the Accounts page
    When I open the Filter sub pockets modal
    Then I should see the Filter Subpockets modal
    When I filter sub pockets by email "{{subPocketFilterEmail}}"
    And I filter sub pockets by date range from "{{filterStartDate}}" to "{{filterEndDate}}"
    And I apply the filter
    Then I should see the filtered results
