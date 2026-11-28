@mod @mod_mootimeter @mootimetertool_info @javascript
Feature: Show an info page in a mootimeter
  In order to guide participants through a presentation
  As a teacher
  I need to show formatted content between interactive pages

  Background:
    Given the following "users" exist:
      | username | firstname | lastname |
      | teacher1 | Teacher   | One      |
      | student1 | Student   | One      |
    And the following "courses" exist:
      | fullname | shortname |
      | Course 1 | C1        |
    And the following "course enrolments" exist:
      | user     | course | role           |
      | teacher1 | C1     | editingteacher |
      | student1 | C1     | student        |
    And the following "activities" exist:
      | activity   | name         | course |
      | mootimeter | Mootimeter 1 | C1     |

  Scenario: The teacher edits the content in a modal form and participants see it without answer features
    Given I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on ".mootimeter-radio-card[data-name='info']" "css_element"
    And I set the field with xpath "//input[@aria-label='Question']" to "Welcome"
    And I press the tab key
    And I should see "This page has no content yet."
    And "Show results page." "button" should not exist
    And "Answer overview" "button" should not exist
    And I should not see "Countdown in seconds"
    When I press "Edit content"
    And I set the field "Content" to "Today we learn fractions."
    And I click on "Save changes" "button" in the ".modal-dialog" "css_element"
    Then I should see "Today we learn fractions." in the ".mootimetertool-info-content" "css_element"
    And I click on "Click to show this page to participants." "button"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I should see "Welcome"
    And I should see "Today we learn fractions."
    And "Show results page." "button" should not exist
