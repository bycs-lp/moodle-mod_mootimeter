<?php
// This file is part of Moodle - https://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <https://www.gnu.org/licenses/>.

/**
 * Plugin strings are defined here.
 *
 * @package     mootimetertool_wordcloud
 * @category    string
 * @copyright   2023, ISB Bayern
 * @author      Peter Mayer <peter.mayer@isb.bayern.de>
 * @license     https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['allowduplicateanswers'] = 'Allow students to submit the same answer multiple times';
$string['answernotfound'] = 'The answer {$a} does not exist.';
$string['answers_max_number'] = 'Maximum number of answers per participant (0: unlimited)';
$string['answertoolong'] = 'An answer can have at most {$a} characters.';
$string['csv_term'] = 'Term';
$string['duplicateanswer'] = 'Duplicate answers are not allowed';
$string['emptyanswer'] = 'Empty answers are not allowed';
$string['no_answer'] = 'There are no answers yet.';
$string['no_answer_due_to_showteacherpermission'] = 'The teacher must first allow the answers to be displayed.';
$string['pluginname'] = 'Wordcloud';
$string['privacy:answerspath'] = 'Answers';
$string['privacy:metadata:mootimetertool_wordcloud_answers'] = 'The wordcloud tool stores user submissions.';
$string['privacy:metadata:mootimetertool_wordcloud_answers:answer'] = 'Answer';
$string['privacy:metadata:mootimetertool_wordcloud_answers:pageid'] = 'Page ID';
$string['privacy:metadata:mootimetertool_wordcloud_answers:timecreated'] = 'Submission created';
$string['privacy:metadata:mootimetertool_wordcloud_answers:timemodified'] = 'Submission modified';
$string['privacy:metadata:mootimetertool_wordcloud_answers:userid'] = 'User ID';
$string['show_results'] = 'Show result wordcloud';
$string['submit'] = 'Submit';
$string['tool_description_short'] = "Collect words or statements live";
$string['toomanyanswers'] = 'You reached the maximum amount of answers';
$string['type_answer'] = 'Insert a word or statement and hit Enter.';
$string['wordcloud_aria_label'] = 'Word cloud with {$a} terms';
$string['wordsnotshown'] = 'Words that do not fit into the cloud: {$a}';
