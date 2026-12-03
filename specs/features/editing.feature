Feature: Editing and errors

  Background:
    Given the calculator is open

  @REQ-006 @smoke
  Scenario: Division by zero shows a message
    When I press "5/0="
    Then the display shows "Can't ÷ 0"

  @REQ-010
  Scenario: AC clears everything
    When I press "12+3C"
    Then the display shows "0"
    And the expression is empty

  @REQ-010
  Scenario: Backspace removes the last digit
    When I press "123B"
    Then the display shows "12"
    When I press "BBB"
    Then the display shows "0"

  @REQ-010
  Scenario: Only one decimal point per number
    When I press "1..5"
    Then the display shows "1.5"

  @REQ-010
  Scenario: ± toggles the sign
    When I press "7S"
    Then the display shows "−7"
    When I press "S"
    Then the display shows "7"
