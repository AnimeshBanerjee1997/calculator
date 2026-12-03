# Frontend bug registry. Every fixed UI bug gets a scenario here, tagged with its ID,
# so it can never come back unnoticed. Never delete one. Server and engine bugs live
# in test/regression/bugs.test.js. See docs/REGRESSION.md.
@regression
Feature: Fixed UI bugs stay fixed

  Background:
    Given the calculator is open

  @BUG-006 @REQ-010
  Scenario: ± right after an operator starts a new negative number
    # Before the fix this gave 5 + (−53)
    When I press "5+S3="
    Then the display shows "2"

  @BUG-007 @REQ-011
  Scenario: Keys pressed while a calculation is in flight are ignored
    Given the server takes 1500 ms to answer
    When I press "2+3="
    And I press "9"
    # Before the fix the display flickered to "39" until the answer arrived
    Then the display immediately shows "3"
    And the display shows "5"

  @BUG-008 @REQ-011
  Scenario: Starting a new number after "=" clears the old expression
    When I press "2+2="
    Then the expression shows "2 + 2 ="
    When I press "7"
    Then the expression is empty
