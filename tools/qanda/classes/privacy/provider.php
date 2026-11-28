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

namespace mootimetertool_qanda\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use mod_mootimeter\privacy\mootimeter_plugin_request_data;
use mootimetertool_qanda\qanda;

/**
 * Privacy provider of the questions and votes on Q&A pages.
 *
 * Deleting the data of a participant deletes the own questions with all votes for them, and the own votes. The number
 * of votes of a question is a sum without reference to the voters.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \mod_mootimeter\privacy\mootimetertool_provider,
    \mod_mootimeter\privacy\mootimetertool_user_provider {
    /** @var string SQL joining the pages of the activity of a module context, see the parameters of {@see self::params()}. */
    const PAGES_SQL = "FROM {context} ctx
                       JOIN {course_modules} cm ON cm.id = ctx.instanceid AND ctx.contextlevel = :contextlevel
                       JOIN {modules} m ON cm.module = m.id AND m.name = :modulename
                       JOIN {mootimeter_pages} p ON p.instance = cm.instance";

    /**
     * Get the parameters of {@see self::PAGES_SQL}.
     *
     * @return array
     */
    private static function params(): array {
        return ['contextlevel' => CONTEXT_MODULE, 'modulename' => 'mootimeter'];
    }

    #[\Override]
    public static function get_metadata(collection $collection): collection {
        $collection->add_database_table(
            'mootimetertool_qanda_questions',
            [
                'usermodified' => 'privacy:metadata:mootimetertool_qanda_questions:usermodified',
                'pageid' => 'privacy:metadata:mootimetertool_qanda_questions:pageid',
                'text' => 'privacy:metadata:mootimetertool_qanda_questions:text',
                'timecreated' => 'privacy:metadata:mootimetertool_qanda_questions:timecreated',
            ],
            'privacy:metadata:mootimetertool_qanda_questions'
        );
        $collection->add_database_table(
            'mootimetertool_qanda_votes',
            [
                'usermodified' => 'privacy:metadata:mootimetertool_qanda_votes:usermodified',
                'questionid' => 'privacy:metadata:mootimetertool_qanda_votes:questionid',
                'weight' => 'privacy:metadata:mootimetertool_qanda_votes:weight',
                'timecreated' => 'privacy:metadata:mootimetertool_qanda_votes:timecreated',
            ],
            'privacy:metadata:mootimetertool_qanda_votes'
        );
        return $collection;
    }

    #[\Override]
    public static function get_context_for_userid_within_mootimetertool(int $userid, contextlist $contextlist) {
        foreach (['mootimetertool_qanda_questions', 'mootimetertool_qanda_votes'] as $table) {
            $contextlist->add_from_sql(
                "SELECT ctx.id " . self::PAGES_SQL . " JOIN {" . $table . "} t ON t.pageid = p.id AND t.usermodified = :userid",
                self::params() + ['userid' => $userid]
            );
        }
        return $contextlist;
    }

    #[\Override]
    public static function get_userids_from_context(userlist $userlist) {
        foreach (['mootimetertool_qanda_questions', 'mootimetertool_qanda_votes'] as $table) {
            $userlist->add_from_sql(
                'userid',
                "SELECT t.usermodified AS userid " . self::PAGES_SQL . " JOIN {" . $table . "} t ON t.pageid = p.id
                  WHERE ctx.id = :contextid",
                self::params() + ['contextid' => $userlist->get_context()->id]
            );
        }
    }

    #[\Override]
    public static function export_mootimetertool_user_data(mootimeter_plugin_request_data $exportdata) {
        $page = $exportdata->get_page();
        if ($page->tool !== 'qanda') {
            return;
        }
        $qanda = new qanda();
        $userid = (int) $exportdata->get_user()->id;
        $questions = $qanda->get_questions($page);

        $asked = [];
        foreach ($questions as $question) {
            if ((int) $question->usermodified === $userid) {
                $asked[] = [
                    'question' => $question->text,
                    'votes' => (int) $question->votes,
                    'timecreated' => transform::datetime((int) $question->timecreated),
                ];
            }
        }
        $voted = [];
        foreach ($qanda->get_user_votes($page, $userid) as $questionid => $weight) {
            $voted[] = ['question' => $questions[$questionid]->text, 'votes' => $weight];
        }
        if (!$asked && !$voted) {
            return;
        }
        $path = array_merge($exportdata->get_subcontext(), [get_string('privacy:questionspath', 'mootimetertool_qanda')]);
        writer::with_context($exportdata->get_context())->export_data($path, (object) [
            'questions' => $asked,
            'votes' => $voted,
        ]);
    }

    #[\Override]
    public static function delete_answers_for_context(mootimeter_plugin_request_data $requestdata) {
        if ($requestdata->get_page()->tool === 'qanda') {
            (new qanda())->delete_all_answers($requestdata->get_page());
        }
    }

    #[\Override]
    public static function delete_answers_for_user($requestdata) {
        if ($requestdata->get_page()->tool === 'qanda') {
            (new qanda())->delete_answers($requestdata->get_page(), ['usermodified' => $requestdata->get_user()->id]);
        }
    }
}
