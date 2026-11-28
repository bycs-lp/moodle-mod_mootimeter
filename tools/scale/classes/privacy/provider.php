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

namespace mootimetertool_scale\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use mod_mootimeter\privacy\mootimeter_plugin_request_data;
use mootimetertool_scale\scale;

/**
 * Privacy provider of the ratings on scale pages.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \mod_mootimeter\privacy\mootimetertool_provider,
    \mod_mootimeter\privacy\mootimetertool_user_provider {
    #[\Override]
    public static function get_metadata(collection $collection): collection {
        $collection->add_database_table(
            'mootimetertool_scale_answers',
            [
                'usermodified' => 'privacy:metadata:mootimetertool_scale_answers:usermodified',
                'pageid' => 'privacy:metadata:mootimetertool_scale_answers:pageid',
                'statementid' => 'privacy:metadata:mootimetertool_scale_answers:statementid',
                'value' => 'privacy:metadata:mootimetertool_scale_answers:value',
                'timecreated' => 'privacy:metadata:mootimetertool_scale_answers:timecreated',
            ],
            'privacy:metadata:mootimetertool_scale_answers'
        );
        return $collection;
    }

    #[\Override]
    public static function get_context_for_userid_within_mootimetertool(int $userid, contextlist $contextlist) {
        $sql = "SELECT DISTINCT ctx.id
                  FROM {course_modules} cm
                  JOIN {modules} m ON cm.module = m.id AND m.name = :modulename
                  JOIN {context} ctx ON cm.id = ctx.instanceid AND ctx.contextlevel = :contextlevel
                  JOIN {mootimeter_pages} p ON p.instance = cm.instance
                  JOIN {mootimetertool_scale_answers} a ON a.pageid = p.id AND a.usermodified = :userid";
        $contextlist->add_from_sql($sql, ['modulename' => 'mootimeter', 'contextlevel' => CONTEXT_MODULE, 'userid' => $userid]);
        return $contextlist;
    }

    #[\Override]
    public static function get_userids_from_context(userlist $userlist) {
        $sql = "SELECT a.usermodified AS userid
                  FROM {context} ctx
                  JOIN {course_modules} cm ON cm.id = ctx.instanceid
                  JOIN {modules} m ON cm.module = m.id AND m.name = :modulename
                  JOIN {mootimeter_pages} p ON p.instance = cm.instance
                  JOIN {mootimetertool_scale_answers} a ON a.pageid = p.id
                 WHERE ctx.id = :contextid AND ctx.contextlevel = :contextlevel";
        $userlist->add_from_sql('userid', $sql, [
            'modulename' => 'mootimeter',
            'contextid' => $userlist->get_context()->id,
            'contextlevel' => CONTEXT_MODULE,
        ]);
    }

    #[\Override]
    public static function export_mootimetertool_user_data(mootimeter_plugin_request_data $exportdata) {
        $page = $exportdata->get_page();
        if ($page->tool !== 'scale') {
            return;
        }
        $scale = new scale();
        $response = $scale->get_responses($page)[(int) $exportdata->get_user()->id] ?? null;
        if (!$response) {
            return;
        }
        $statements = $scale->get_statements($page);
        $ratings = [];
        foreach ($response['values'] as $statementid => $value) {
            $ratings[] = [
                'statement' => format_string((string) $statements[$statementid]->text, true, [
                    'context' => $exportdata->get_context(),
                ]),
                'rating' => $value,
            ];
        }
        $path = array_merge($exportdata->get_subcontext(), [get_string('privacy:ratingspath', 'mootimetertool_scale')]);
        writer::with_context($exportdata->get_context())->export_data($path, (object) [
            'ratings' => $ratings,
            'timecreated' => transform::datetime($response['timecreated']),
        ]);
    }

    #[\Override]
    public static function delete_answers_for_context(mootimeter_plugin_request_data $requestdata) {
        if ($requestdata->get_page()->tool === 'scale') {
            (new scale())->delete_all_answers($requestdata->get_page());
        }
    }

    #[\Override]
    public static function delete_answers_for_user($requestdata) {
        if ($requestdata->get_page()->tool === 'scale') {
            (new scale())->delete_answers($requestdata->get_page(), ['usermodified' => $requestdata->get_user()->id]);
        }
    }
}
