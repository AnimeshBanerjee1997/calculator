@REQ-011
Feature: Chained calculations
  Operations are applied left to right, the last operator pressed wins,
  and a result can be used as the start of the next calculation.

  Background:
    Given the calculator is open

  Scenario: Operations chain left to right
    When I press "2+3*4="
    Then the display shows "20"

  Scenario: Changing the operator before the second number replaces it
    When I press "8+-*3="
    Then the display shows "24"

  Scenario: Keep calculating on a result
    When I press "5*5="
    And I press "+5="
    Then the display shows "30"
