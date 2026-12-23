@mod @mod_mootimeter @mootimetertool_scale @javascript
Feature: Rate statements on a scale in a mootimeter
  In order to get a picture of the self-assessment of my students
  As a teacher
  I need a scale page whose statements participants rate with a slider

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

  Scenario: Students rate two statements with the keyboard and the teacher sees the statistics
    Given I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on ".mootimeter-radio-card[data-name='scale']" "css_element"
    And I set the field with xpath "//input[@aria-label='Question']" to "How confident are you?"
    And I press the tab key
    And I press "Add statement"
    And I set the field with xpath "//input[@aria-label='Statement 1']" to "Fractions"
    And I press the tab key
    And I set the field with xpath "//input[@aria-label='Statement 2']" to "Decimals"
    And I press the tab key
    And I set the field with xpath "//input[@aria-label='Label of the minimum']" to "not at all"
    And I press the tab key
    And I click on "Click to show this page to participants." "button"
    And I log out
    When I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I should see "not at all"
    And the "aria-disabled" attribute of "Submit" "button" should contain "true"
    And I click on "//input[@type='range'][@aria-label='Fractions']" "xpath_element"
    And I press the right key
    And I click on "//input[@type='range'][@aria-label='Decimals']" "xpath_element"
    And I press "Submit"
    Then I should see "Your ratings have been saved."
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on "Show results page." "button"
    And I should see "Means of all statements"
    And I should see "Mean: 4" in the "[data-region='statistics']" "css_element"
    And I click on "Decimals" "button" in the "[role='tablist']" "css_element"
    And I should see "Median: 3" in the "[data-region='statistics']" "css_element"
    And I click on "Answer overview" "button"
    And I should see "Student One" in the "table" "css_element"
