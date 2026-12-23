@mod @mod_mootimeter @mootimetertool_ranking @javascript
Feature: Rank statements in a mootimeter
  In order to find out what matters most to my students
  As a teacher
  I need a page where participants collect statements and bring them into an order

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

  Scenario: Participants suggest statements in the first phase and rank them in the second phase
    Given I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on ".mootimeter-radio-card[data-name='ranking']" "css_element"
    And I set the field with xpath "//input[@aria-label='Question']" to "What matters most?"
    And I press the tab key
    And I click on "The participants suggest them in a first phase" "text"
    And I should see "Phase 1: participants suggest statements."
    And I click on "Click to show this page to participants." "button"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I set the field "Your statement" to "Climate"
    And I press "Suggest"
    And I should see "Climate" in the "[data-region='suggestions']" "css_element"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student2"
    And I set the field "Your statement" to "Energy"
    And I press "Suggest"
    And I should see "Climate" in the "[data-region='suggestions']" "css_element"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on "//div[@data-region='phasetoggle']//label" "xpath_element"
    And I log out
    When I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I should not see "Your statement"
    And I click on "(//button[starts-with(@aria-label, 'Move down')])[1]" "xpath_element"
    And I press "Submit"
    Then I should see "Your ranking has been saved."
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on "Show results page." "button"
    And I should see "Rankings: 1" in the "[data-region='summary']" "css_element"
    And I should see "Climate" in the "[data-region='results']" "css_element"
    And I should see "Energy" in the "[data-region='results']" "css_element"
    And I click on "Answer overview" "button"
    And I should see "Student One" in the "table" "css_element"

  Scenario: The teacher adds the statements on the page and defines the correct order
    Given I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on ".mootimeter-radio-card[data-name='ranking']" "css_element"
    And I click on "Add a statement" "button" in the "#mootimeter-pagecontent" "css_element"
    And I set the field "New statement" to "Middle Ages"
    And I click on "Add a statement" "button" in the ".mootimeter-modal-content" "css_element"
    And I set the field "New statement" to "Stone Age"
    And I click on "Add a statement" "button" in the ".mootimeter-modal-content" "css_element"
    And I click on "Close" "button" in the ".mootimeter-modal-content" "css_element"
    And I should see "2 statements" in the "[data-region='itemcount']" "css_element"
    And I click on "There is a correct order" "text"
    And I click on "Define the correct order" "button" in the "#mootimeter-pagecontent" "css_element"
    And I click on "Move up: Stone Age" "button" in the ".mootimetertool-ranking-modal" "css_element"
    And I click on "Save the correct order" "button" in the ".mootimetertool-ranking-modal" "css_element"
    And the field with xpath "//ol[@data-region='items']/li[1]//input" matches value "Stone Age"
    And I click on "Click to show this page to participants." "button"
    And I log out
    When I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I should see "Stone Age"
    And I press "Submit"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on "Show results page." "button"
    Then I should see "of 1 completely correct" in the "[data-region='summary']" "css_element"
    And I should see "Correct place: 1" in the "[data-region='results']" "css_element"

  Scenario: Participants vote statements up and down within their budget
    Given I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on ".mootimeter-radio-card[data-name='ranking']" "css_element"
    And I click on "They vote statements up and down" "text"
    And I set the field "Up votes per participant (0: unlimited)" to "1"
    And I press the tab key
    And I click on "Participants see the scores while voting" "text"
    And I click on "Add a statement" "button" in the "#mootimeter-pagecontent" "css_element"
    And I set the field "New statement" to "Climate"
    And I click on "Add a statement" "button" in the ".mootimeter-modal-content" "css_element"
    And I set the field "New statement" to "Energy"
    And I click on "Add a statement" "button" in the ".mootimeter-modal-content" "css_element"
    And I click on "Close" "button" in the ".mootimeter-modal-content" "css_element"
    And I click on "Click to show this page to participants." "button"
    And I log out
    When I am on the "Mootimeter 1" "mootimeter activity" page logged in as "student1"
    And I should see "1 up votes left"
    And I click on "Vote up: Climate" "button"
    Then I should see "0 up votes left"
    And the "Vote up: Energy" "button" should be disabled
    And I click on "Vote down: Energy" "button"
    And I log out
    And I am on the "Mootimeter 1" "mootimeter activity" page logged in as "teacher1"
    And I click on "Vote up: Climate" "button"
    And I should see "0 up votes left"
    And I click on "Show results page." "button"
    And I should see "Climate" in the "(//*[@data-region='results']//li)[1]" "xpath_element"
    And I should see "Score: 2" in the "(//*[@data-region='results']//li)[1]" "xpath_element"
    And I should see "Score: -1" in the "(//*[@data-region='results']//li)[last()]" "xpath_element"
