@REQ-014
Feature: Works on every device
  Runs on desktop and mobile (see projects in playwright.config.js).

  Background:
    Given the calculator is open

  Scenario: No horizontal scrolling
    Then the page does not scroll horizontally

  @smoke
  Scenario: No console errors while calculating
    When I press "1+1="
    Then there are no console errors

  Scenario Outline: No serious accessibility violations in <scheme> mode
    # WCAG 2 A/AA, checked with axe-core. Includes colour contrast for both themes.
    Given the color scheme is "<scheme>"
    When I press "9999999999*2="
    Then the page has no serious accessibility violations

    Examples:
      | scheme |
      | light  |
      | dark   |
