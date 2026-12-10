@regression @fullSuite @smoke @primaryPocketDashboard

Feature: Primary Pocket Dashboard

  Background:
    Given I am logged into the Primary Pocket Dashboard

# Layout and navigation checks are combined into one scenario because they are
# all read-only assertions on the same dashboard page. This avoids repeating
# the login/page-load for every individual assertion.
@primaryPocketDashboard1
Scenario: Verify the dashboard sections and all sidebar menus
        Then I should see the Dashboard title
        And I should see the Your Balances section
        And I should see the Quick Actions section
        And I should see the Exchange Rates section
        And I should see the Recent Transactions section
        And I should see the Home menu
        And I should see the Transactions menu
        And I should see the Accounts menu
        And I should see the Audit Log menu
        And I should see the Send Money menu
        And I should see the Settings menu

@primaryPocketDashboard2
Scenario: Verify Quick action section Send Money, Convert Funds and Create a sub pocket button works
        Then I should see the Dashboard title
        When I click the send money button 
        Then I should see the send money page
        When I click the convert funds button 
        Then I should see the convert funds page
        When I click the create a sub pocket button 
        Then I should see the create a sub pocket page

@primaryPocketDashboard3
Scenario: Validate Exchange rate section and see all our rate page
        And I should see the Exchange Rates section
        And I should see the Currency and Rate headers
        Then every currency should have a corresponding exchange rate
        When I click on See all our rates
        Then I should be redirected to the Exchange Rates page
        Then I validate that every currency conversion row should contain valid data in Exchange rate page

@primaryPocketDashboard4
Scenario: Validate Recent Transactions section and navigation to the Transactions page
    Then I should see the Recent Transactions section
    And I should see a list of recent transactions
    And each transaction should display valid information
    When I click the Transactions menu
    Then I should be redirected to the Transactions page
    And I should validate the Export Transactions button on the Transactions page
