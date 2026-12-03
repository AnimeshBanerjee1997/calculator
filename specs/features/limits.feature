Feature: 10-digit limits
  Numbers entered and results shown can have at most 10 digits.

  Background:
    Given the calculator is open

  @REQ-003 @smoke
  Scenario: A result over 10 digits shows Limit Over
    When I press "9999999999*2="
    Then the display shows "Limit Over"
    And the notice says "Result is more than 10 digits"
    And the display is in the error state

  @REQ-003
  Scenario: A 10-digit result is shown normally
    When I press "9999999998+1="
    Then the display shows "9999999999"
    And the display is not in the error state

  @REQ-005
  Scenario: Input stops at 10 digits
    When I press "12345678901"
    Then the display shows "1234567890"
    And the digit meter shows "10/10"
    And the notice says "Max 10 digits per number"

  @REQ-003 @REQ-011
  Scenario: Limit Over in the middle of a chain stops the chain
    When I press "9999999999+1+"
    Then the display shows "Limit Over"

  @REQ-003
  Scenario: Typing after an error starts a new number
    When I press "9999999999*9="
    And I press "4"
    Then the display shows "4"
    And the display is not in the error state
