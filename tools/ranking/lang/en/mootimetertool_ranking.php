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
 * Strings of the ranking tool.
 *
 * @package    mootimetertool_ranking
 * @category   string
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['additem'] = 'Add a statement';
$string['additem_placeholder'] = 'New statement';
$string['allowownvotes'] = 'Participants may vote for their own suggestions';
$string['averageposition'] = 'Average place';
$string['collecting'] = 'Suggest statements. They will be ranked once the teacher starts the ranking.';
$string['correctcount'] = '{$a->count} of {$a->total} on the correct place';
$string['correctorder_defined'] = 'The numbers show the correct order. Change it with the sort button next to the tool name.';
$string['correctorder_help'] = 'Rankings are compared with it. Define it on the page with the sort button next to the tool name.';
$string['correctorder_undefined'] = 'Bring the statements into the correct order and save it.';
$string['correctposition'] = 'Correct place';
$string['definecorrectorder'] = 'Define the correct order';
$string['deleteitem'] = 'Delete statement';
$string['deleteitem_confirm'] = 'Do you really want to delete the statement?';
$string['downvotes'] = 'Down votes';
$string['downvotesleft'] = '{$a} down votes left';
$string['downvotesperuser'] = 'Down votes per participant (0: unlimited)';
$string['duplicateitem'] = 'This statement exists already.';
$string['edititem'] = 'Edit statement';
$string['emptyitem'] = 'Empty statements are not allowed.';
$string['fullycorrect'] = '{$a->count} of {$a->total} completely correct';
$string['hascorrectorder'] = 'There is a correct order';
$string['incompleteranking'] = 'The ranking must contain all statements of the page exactly once.';
$string['invalidvote'] = 'A vote must be 1, -1 or 0.';
$string['item'] = 'Statement';
$string['itemadded'] = 'Added: {$a}';
$string['itemcount'] = '{$a} statements. Statements are added and edited on the page itself.';
$string['itemnotfound'] = 'The statement {$a} does not exist.';
$string['itemslocked'] = 'Rankings exist: statements can not be added, removed or reordered anymore, only corrected.';
$string['itemsperuser'] = 'Maximum number of suggestions per participant (0: unlimited)';
$string['itemtoolong'] = 'A statement can have at most {$a} characters.';
$string['method'] = 'How do participants rank the statements?';
$string['method_order'] = 'They sort all statements';
$string['method_votes'] = 'They vote statements up and down';
$string['movedown'] = 'Move down';
$string['movedto'] = '{$a->item} moved to place {$a->position}';
$string['moveup'] = 'Move up';
$string['nodownvotesleft'] = 'You have no down votes left.';
$string['noitems'] = 'There are no statements yet.';
$string['noitems_teacher'] = 'There are no statements yet. Add them with the plus button next to the tool name.';
$string['notcollecting'] = 'Statements can only be suggested in the collection phase.';
$string['notranking'] = 'The statements can only be ranked in the ranking phase.';
$string['noupvotesleft'] = 'You have no up votes left.';
$string['ownitem'] = 'You can not vote for your own statement.';
$string['phase'] = 'Phase';
$string['phase_collect'] = 'Phase 1: participants suggest statements.';
$string['phase_needitems'] = 'At least two statements are needed to start the ranking.';
$string['phase_rank'] = 'Phase 2: participants rank the statements.';
$string['phasetoggle'] = 'Ranking phase';
$string['phasetoggle_collect'] = 'Phase 1: Collect';
$string['phasetoggle_rank'] = 'Phase 2: Rank';
$string['place'] = 'Place';
$string['pluginname'] = 'Ranking';
$string['privacy:metadata:mootimetertool_ranking_answers'] = 'The places or votes participants gave the statements of ranking pages.';
$string['privacy:metadata:mootimetertool_ranking_answers:itemid'] = 'The statement';
$string['privacy:metadata:mootimetertool_ranking_answers:timecreated'] = 'The time the ranking was submitted';
$string['privacy:metadata:mootimetertool_ranking_answers:usermodified'] = 'The participant who ranked or voted';
$string['privacy:metadata:mootimetertool_ranking_answers:value'] = 'The place of the statement or the vote';
$string['privacy:metadata:mootimetertool_ranking_items'] = 'The statements participants suggested on ranking pages.';
$string['privacy:metadata:mootimetertool_ranking_items:text'] = 'The statement';
$string['privacy:metadata:mootimetertool_ranking_items:timecreated'] = 'The time the statement was suggested';
$string['privacy:metadata:mootimetertool_ranking_items:usermodified'] = 'The participant who suggested the statement';
$string['privacy:rankingpath'] = 'Ranking';
$string['ranked'] = 'Your ranking has been saved. You can change and submit it again.';
$string['ranking'] = 'Ranking';
$string['rankinghint'] = 'Bring the statements into an order: drag them or use the arrow buttons. The first one is on the first place.';
$string['responsenotfound'] = 'The response {$a} does not exist.';
$string['responses'] = 'Rankings: {$a}';
$string['resultsnotpublished'] = 'The teacher must first allow the results to be displayed.';
$string['savecorrectorder'] = 'Save the correct order';
$string['score'] = 'Score';
$string['showscores'] = 'Participants see the scores while voting';
$string['source'] = 'Who writes the statements?';
$string['source_participants'] = 'The participants suggest them in a first phase';
$string['source_teacher'] = 'The teacher';
$string['startcollecting'] = 'Back to collecting';
$string['startranking'] = 'Start ranking';
$string['submit'] = 'Submit';
$string['submitted'] = 'Your ranking has been saved.';
$string['suggest'] = 'Suggest';
$string['suggestedby'] = 'suggested by a participant';
$string['suggestionsleft'] = '{$a} suggestions left';
$string['suggestitem'] = 'Your statement';
$string['tool_description_short'] = 'Bring statements into an order, optionally collected from the participants first';
$string['toomanyitems'] = 'A page can have at most {$a} statements.';
$string['toomanysuggestions'] = 'You can suggest at most {$a} statements.';
$string['upvotes'] = 'Up votes';
$string['upvotesleft'] = '{$a} up votes left';
$string['upvotesperuser'] = 'Up votes per participant (0: unlimited)';
$string['votedown'] = 'Vote down';
$string['votehint'] = 'Vote the statements up or down. Click again to withdraw your vote.';
$string['votes'] = 'Votes';
$string['voteup'] = 'Vote up';
$string['wrongmethod'] = 'This page is ranked in another way.';
