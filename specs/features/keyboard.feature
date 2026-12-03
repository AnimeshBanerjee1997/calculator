@REQ-012
Feature: Keyboard input
  Every calculator key has a keyboard shortcut:
  0–9, ".", "+ - * /", Enter or "=", Backspace, Esc (clear all), F9 (±).

  Background:
    Given the calculator is open

  @smoke
  Scenario: A full calculation from the keyboard
    When I type "144/12" on the keyboard
    And I press the "Enter" key
    Then the display shows "12"
    When I press the "Escape" key
    Then the display shows "0"
