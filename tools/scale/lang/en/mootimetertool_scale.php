<?php
// This file is part of Moodle - http://moodle.org/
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
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Strings of the scale tool.
 *
 * @package    mootimetertool_scale
 * @category   string
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['addstatement'] = 'Add statement';
$string['allstatementsrequired'] = 'Please rate all statements.';
$string['atleastonerating'] = 'Please rate at least one statement.';
$string['atleastonestatement'] = 'A page needs at least one statement.';
$string['csv_mean'] = 'Mean';
$string['csv_median'] = 'Median';
$string['csv_statement'] = 'Statement';
$string['deletestatement'] = 'Deleting the statement also deletes its ratings.';
$string['labelmax'] = 'Label of the maximum';
$string['labelmid'] = 'Label of the middle (optional)';
$string['labelmin'] = 'Label of the minimum';
$string['mean'] = 'Mean';
$string['means'] = 'Means of all statements';
$string['median'] = 'Median';
$string['notrated'] = 'not rated';
$string['outofrange'] = 'The rating must be a whole number from {$a->min} to {$a->max}.';
$string['pluginname'] = 'Scale';
$string['privacy:metadata:mootimetertool_scale_answers'] = 'The ratings participants gave on scale pages.';
$string['privacy:metadata:mootimetertool_scale_answers:pageid'] = 'The page of the rating';
$string['privacy:metadata:mootimetertool_scale_answers:statementid'] = 'The rated statement';
$string['privacy:metadata:mootimetertool_scale_answers:timecreated'] = 'The time the rating was submitted';
$string['privacy:metadata:mootimetertool_scale_answers:usermodified'] = 'The participant who rated';
$string['privacy:metadata:mootimetertool_scale_answers:value'] = 'The rating';
$string['privacy:ratingspath'] = 'Ratings';
$string['rating'] = 'Rating';
$string['requireall'] = 'Participants must rate all statements';
$string['responsenotfound'] = 'The response {$a} does not exist.';
$string['resultsnotpublished'] = 'The teacher must first allow the results to be displayed.';
$string['scaleinvalid'] = 'The scale must range from -100 to 100 and the maximum must be greater than the minimum.';
$string['scalelocked'] = 'The scale can not be changed once ratings exist.';
$string['scalemax'] = 'Maximum of the scale';
$string['scalemin'] = 'Minimum of the scale';
$string['statement'] = 'Statement';
$string['statement_placeholder'] = 'Statement (optional with a single statement)';
$string['statements'] = 'Statements';
$string['submit'] = 'Submit';
$string['submitted'] = 'Your ratings have been saved.';
$string['tool_description_short'] = 'Rate statements on a scale, e.g. self-assessment or mood';
$string['toomanystatements'] = 'A page can have at most {$a} statements.';
$string['unknownstatement'] = 'The statement does not belong to this page.';
