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
 * @package     mod_mootimeter
 * @category    string
 * @copyright   2023, ISB Bayern
 * @author      Peter Mayer <peter.mayer@isb.bayern.de>
 * @license     https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['addpage'] = 'Add page';
$string['announce_pagesadded'] = 'A new page is available.';
$string['announce_resultspublished'] = 'The results have been published.';
$string['announce_submissionclosed'] = 'The submission has been closed.';
$string['announce_submissionopened'] = 'The submission has been opened.';
$string['anonymityhint_anonymous'] = 'Your name is not shown with your answer.';
$string['anonymityhint_named'] = 'Teachers can see your name with your answer.';
$string['anonymous_name'] = 'Anonymous';
$string['anonymousmode'] = 'If checked, teachers can not view voters names.';
$string['anonymousmode_desc'] = 'This setting can not be changed when answers exist! Whether somebody answered stays visible through the activity completion.';
$string['anonymousmodelocked'] = 'The anonymous mode can not be changed once answers exist.';
$string['autopublishresults'] = 'Publish the results to participants once the submission is closed';
$string['busy'] = 'Another request is changing the same data. Please try again.';
$string['cachedef_answers'] = 'Contains the pages answers.';
$string['cachedef_lastupdated'] = 'Contains the timestamps for managing frontend live updates.';
$string['cachedef_participation'] = 'Contains the moderators, group members and possible participants of activities.';
$string['cachedef_presence'] = 'Contains the participants currently showing a page. Must be shared by all web servers.';
$string['cachedef_toolsettings'] = 'Contains the settings of the pages loaded in the current request.';
$string['chartcolors'] = 'background color for charts';
$string['chartcolors_desc'] = 'background color for geometric elements, comma-separated list';
$string['completionanswerall'] = 'Answer all visible pages';
$string['completionanswerall_help'] = 'Participants must answer every page that is visible to them. Hidden pages do not count. If another page is shown later, the activity is incomplete again until it is answered as well.';
$string['completionanswerpages'] = 'Answer pages';
$string['completionanswerpages_help'] = 'Participants must answer at least this number of visible pages. Hidden pages do not count, deleted answers are taken back.';
$string['completioncorrectpages'] = 'Answer quiz and ranking pages correctly';
$string['completioncorrectpages_help'] = 'Participants must answer at least this number of visible pages correctly: quiz pages with all correct options and no other one, ranking pages in the correct order, if one is defined. All other pages and anonymous pages do not count, so the completion does not reveal how somebody answered anonymously. A page only counts once its submission is closed, otherwise participants could change their answer until the completion reveals the correct one.';
$string['completiondetail:answerall'] = 'Answer all pages';
$string['completiondetail:answerpages'] = 'Answer pages: {$a}';
$string['completiondetail:correctpages'] = 'Answer quiz and ranking pages correctly: {$a}';
$string['completionpagesatleastone'] = 'Enter at least 1.';
$string['countdown'] = 'Countdown';
$string['countdown_cancel'] = 'Stop countdown';
$string['countdown_custom'] = 'Seconds';
$string['countdown_ended'] = 'Time is up, the submission is closed.';
$string['countdown_extend'] = 'Extend by {$a}';
$string['countdown_remaining'] = 'Remaining time: {$a}';
$string['countdown_start'] = 'Start';
$string['countdown_start_default'] = 'Start {$a} (default)';
$string['countdowndefault'] = 'Countdown in seconds, started when the first participant opens the page (0 = none)';
$string['csv_answer'] = 'Answer';
$string['csv_count'] = 'Count';
$string['csv_participant'] = 'Participant';
$string['csv_time'] = 'Date / time';
$string['default_new_page_visibility'] = 'New pages visible by default';
$string['default_new_page_visibility_desc'] = 'If enabled, new pages are visible by default and can be edited by users immediately';
$string['delete_all_answers_dialog_question'] = 'Do you really want to delete all answers of this page and start from scratch?';
$string['delete_all_answers_dialog_title'] = 'Delete all answers?';
$string['delete_answers_of_user_dialog_question'] = 'Do you really want to delete all answers of this user?';
$string['delete_answers_of_user_dialog_title'] = 'Delete all answers of user';
$string['delete_page'] = 'Delete page';
$string['delete_single_answer_dialog_question'] = 'Do you really want to delete this answer?';
$string['delete_single_answer_dialog_title'] = 'Delete this answer?';
$string['dialogue_move_pagelistelement'] = 'Move question page';
$string['download_results'] = 'Download results as CSV';
$string['enter_question'] = 'Please enter a question.';
$string['instancenotfound'] = 'The mootimeter activity {$a} does not exist.';
$string['invalidcountdown'] = 'The countdown must last between {$a->min} and {$a->max} seconds.';
$string['loading'] = 'Loading! Please wait...';
$string['longpress_toggle_visibility'] = 'Long press to show or hide the page for participants';
$string['modulename'] = 'Mootimeter';
$string['modulename_help'] = 'The Mootimeter activity allows your students to participate live in class in a variety of ways.
<ul>
    <li>Poll: Your learners respond directly to one or more questions.</li>
    <li>Quiz: Live quiz which allows you to show users the correct answers afterwards.</li>
    <li>Wordcloud: Appears immediately after the terms are entered.</li>
    <li>Q&amp;A wall: Your learners ask questions and vote for them, you answer them.</li>
    <li>Scale: Your learners rate one or more statements on a scale.</li>
    <li>Ranking: Your learners sort statements or vote them up and down.</li>
    <li>Info page: Shows texts, images or media between the interactive pages.</li>
</ul>';
$string['modulenameplural'] = 'Mootimeter';
$string['mootimeter:addinstance'] = 'Add mootimeter activity';
$string['mootimeter:moderator'] = 'Mootimeter moderator capability';
$string['mootimeter:view'] = 'Mootimeter view capability';
$string['mootimeter_read_scope_desc'] = 'Allows to view the pages of mootimeter activities, the own answers and the published results, and moderators to view all answers.';
$string['mootimeter_read_scope_summary'] = 'View mootimeter activities';
$string['mootimeter_respond_scope_desc'] = 'Allows to submit and to withdraw own answers in mootimeter activities.';
$string['mootimeter_respond_scope_summary'] = 'Answer in mootimeter activities';
$string['mootimeter_write_scope_desc'] = 'Allows moderators to create, change and delete pages, settings and answers of mootimeter activities.';
$string['mootimeter_write_scope_summary'] = 'Manage mootimeter activities';
$string['mootimetername'] = "Name";
$string['mootimetername_help'] = "Title of the activity";
$string['networkerror'] = 'The server could not be reached. Please check the connection and try again.';
$string['no_pages_header'] = 'Recently there are no questions to answer.';
$string['nocountdown'] = 'No countdown is running.';
$string['notification_success_store_answer'] = 'Answer stored successfully';
$string['page_hidden'] = 'Page {$a} is now hidden from participants.';
$string['page_shown'] = 'Page {$a} is now visible to participants.';
$string['pagechanged'] = 'Somebody else changed this page meanwhile. The page has been reloaded, please check your change and save it again.';
$string['pagedeleted'] = 'This page has been deleted.';
$string['pagelocked'] = 'This page has been locked.';
$string['pagenotfound'] = 'The page {$a} does not exist.';
$string['participation'] = 'Participation';
$string['participation_answered'] = '{$a->answered} answered · {$a->active} online now';
$string['participation_enrolled'] = '{$a} in the course';
$string['participation_enrolled_group'] = '{$a} in the group';
$string['participation_nogroup'] = 'You are not a member of a group, so the participation is not shown.';
$string['participationvisible'] = 'Show the participation counter to participants';
$string['please_select_a_page'] = 'Please select a page, to answer a question';
$string['pluginadministration'] = 'Mootimeter administration';
$string['pluginname'] = 'Mootimeter';
$string['pluginnameplural'] = 'Mootimeter activities';
$string['privacy:metadata:mootimetertoolpluginsummary'] = 'Mootimetertools subplugin summary';
$string['privacy:pagepath'] = 'Path of page with id: {$a}';
$string['question'] = 'Question';
$string['refreshinterval'] = 'Refresh interval';
$string['refreshinterval_desc'] = 'Refresh interval in ms for result polling';
$string['resetuserdata'] = 'Delete user data for {$a}';
$string['select_page_type_heading'] = 'Please select the question type of a new question.';
$string['select_page_type_paragraph'] = '';
$string['settings'] = 'settings';
$string['show_answer_overview'] = 'Answer overview';
$string['show_results'] = 'Show results';
$string['sortorder'] = 'Order';
$string['submission_close'] = 'Close submission';
$string['submission_open'] = 'Open submission';
$string['submissionclosed'] = 'The submission is closed.';
$string['subplugintype_mootimetertool'] = 'Mootimeter tool';
$string['subplugintype_mootimetertool_plural'] = 'Mootimeter tools';
$string['taskrecalculatecompletion'] = 'Recalculate the completion of a mootimeter activity';
$string['title'] = 'Page title';
$string['toolsettings'] = 'Tool settings';
$string['tooltip_content_menu_teacherpermission'] = 'Click to allow students to view the results.';
$string['tooltip_content_menu_teacherpermission_disabled'] = 'Click to hide the results from the students.';
$string['tooltip_delete_all_answers'] = 'Delete all answers';
$string['tooltip_disable_page'] = 'Click to show this page to participants.';
$string['tooltip_enable_page'] = 'Click to hide this page from participants.';
$string['tooltip_fullscreen_compress'] = 'Leave fullscreen mode';
$string['tooltip_fullscreen_expand'] = 'Expand to fullscreen';
$string['tooltip_show_question_page'] = 'Show question page.';
$string['tooltip_show_results_page'] = 'Show results page.';
$string['unknowntool'] = 'The tool is not installed or not enabled.';
$string['viewfailed'] = 'This view could not be shown. Please select the page again or reload the page.';
