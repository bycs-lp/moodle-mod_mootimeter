@mod @mod_mootimeter @mootimetertool_qanda @javascript
Feature: Ask and vote for questions on a Q&A wall in a mootimeter
  In order to answer the most important questions of my students
  As a teacher
  I need a wall where participants ask questions and vote for them

  Background:
    Given the following "users" exist:
      | username | firstname | lastname |
      | teacher1 | Teacher   | One      |
      | student1 | Student   | One      |
      | student2 | Student   | Two      |
    And the following "courses" exist:
      | fullname | shortname |
      | Course 1 | C1        |
    And the following "course enrolments" exist:
      | user     | course | role           |
      | teacher1 | C1     | editingteacher |
      | student1 | C1     | student        |
      | student2 | C1     | student        |
    And the following "activities" exist:
      | activity   | name         | course |
      | mootimeter | Mootimeter 1 | C1     |

  Scenario: Participants ask and vote within their budget, the teacher answers the top question
    Given I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on ".mootimeter-radio-card[data-name='qanda']" "css_element"
    And I set the field with xpath "//input[@aria-label='Question']" to "Questions about fractions"
    And I press the tab key
    And I set the field "Number of votes per participant (0: unlimited)" to "1"
    And I press the tab key
    And I click on "Click to show this page to participants." "button"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I set the field "Your question" to "What is a denominator?"
    And I press "Ask"
    And I should see "What is a denominator?" in the "[data-region='questions']" "css_element"
    And the "Vote: What is a denominator?" "button" should be disabled
    And I log out
    When I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student2"
    And I set the field "Your question" to "Why do we need fractions?"
    And I press "Ask"
    And I should see "1 votes left"
    And I click on "Vote: What is a denominator?" "button"
    Then I should see "0 votes left"
    And I should see "1" in the "(//*[@data-region='questions']//*[@data-region='votes'])[1]" "xpath_element"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on "Show results page." "button"
    And I should see "What is a denominator?" in the "(//*[@data-region='results']//li)[1]" "xpath_element"
    And I click on "Mark as answered" "button" in the "(//*[@data-region='results']//li)[1]" "xpath_element"
    And I should see "What is a denominator?" in the "(//*[@data-region='results']//li)[last()]" "xpath_element"
    And I should see "Answered" in the "(//*[@data-region='results']//li)[last()]" "xpath_element"
    And "[data-region='results'] .mootimetertool-qanda-separator" "css_element" should exist
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student2"
    And I should see "What is a denominator?" in the "(//*[@data-region='questions']//li)[last()]" "xpath_element"
    And the "Vote: What is a denominator?" "button" should be disabled
