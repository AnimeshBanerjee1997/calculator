@REQ-013
Feature: History
  Past calculations are listed and a past result can be reused.

  Background:
    Given the calculator is open

  Scenario: Calculations are recorded and a result can be reused
    Then the history is empty
    When I press "6*7="
    And I press "C"
    Then the latest history entry contains "6 × 7 ="
    And the latest history entry contains "42"
    When I click the latest history entry
    Then the display shows "42"

  Scenario: Errors are recorded too
    When I press "9999999999*2="
    Then the latest error in history contains "Limit Over"

  Scenario: Clearing the history empties the list
    When I press "1+1="
    And I clear the history
    Then the history has 0 entries
