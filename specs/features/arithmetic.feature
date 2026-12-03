@REQ-001
Feature: Basic arithmetic
  As a user I want to add, subtract, multiply and divide two numbers
  so that I get the correct result on the display.

  Background:
    Given the calculator is open

  @smoke
  Scenario Outline: <keys> shows <result>
    When I press "<keys>"
    Then the display shows "<result>"

    Examples:
      | keys  | result |
      | 12+7= | 19     |
      | 9-15= | −6     |
      | 6*7=  | 42     |
      | 10/4= | 2.5    |

  @REQ-004
  Scenario: A result with a long decimal part is rounded to 10 digits
    When I press "1/3="
    Then the display shows "0.333333333"

  @REQ-002
  Scenario: Decimal arithmetic is exact
    When I press ".1+.2="
    Then the display shows "0.3"

  Scenario: The full expression is shown after equals
    When I press "12+7="
    Then the expression shows "12 + 7 ="
