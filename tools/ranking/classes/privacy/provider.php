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

namespace mootimetertool_ranking\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use mod_mootimeter\privacy\mootimeter_plugin_request_data;
use mootimetertool_ranking\ranking;

/**
 * Privacy provider of the rankings and suggested statements on ranking pages.
 *
 * Deleting the data of a participant deletes the rankings and removes the author from the suggested statements, which
 * other participants may have ranked already.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \mod_mootimeter\privacy\mootimetertool_provider,
    \mod_mootimeter\privacy\mootimetertool_user_provider {
    /** @var string SQL joining the pages of the activity of a module context, see {@see self::params()}. */
    const PAGES_SQL = "FROM {context} ctx
                       JOIN {course_modules} cm ON cm.id = ctx.instanceid AND ctx.contextlevel = :contextlevel
                       JOIN {modules} m ON cm.module = m.id AND m.name = :modulename
                       JOIN {mootimeter_pages} p ON p.instance = cm.instance";

    /** @var string[] Conditions selecting the personal data of the tables. */
    const TABLES = [
        'mootimetertool_ranking_answers' => 't.pageid = p.id',
        'mootimetertool_ranking_items' => 't.pageid = p.id AND t.suggested = 1',
    ];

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
            'mootimetertool_ranking_answers',
            [
                'usermodified' => 'privacy:metadata:mootimetertool_ranking_answers:usermodified',
                'itemid' => 'privacy:metadata:mootimetertool_ranking_answers:itemid',
                'value' => 'privacy:metadata:mootimetertool_ranking_answers:value',
                'timecreated' => 'privacy:metadata:mootimetertool_ranking_answers:timecreated',
            ],
            'privacy:metadata:mootimetertool_ranking_answers'
        );
        $collection->add_database_table(
            'mootimetertool_ranking_items',
            [
                'usermodified' => 'privacy:metadata:mootimetertool_ranking_items:usermodified',
                'text' => 'privacy:metadata:mootimetertool_ranking_items:text',
                'timecreated' => 'privacy:metadata:mootimetertool_ranking_items:timecreated',
            ],
            'privacy:metadata:mootimetertool_ranking_items'
        );
        return $collection;
    }

    #[\Override]
    public static function get_context_for_userid_within_mootimetertool(int $userid, contextlist $contextlist) {
        foreach (self::TABLES as $table => $join) {
            $contextlist->add_from_sql(
                "SELECT ctx.id " . self::PAGES_SQL . " JOIN {" . $table . "} t ON $join AND t.usermodified = :userid",
                self::params() + ['userid' => $userid]
            );
        }
        return $contextlist;
    }

    #[\Override]
    public static function get_userids_from_context(userlist $userlist) {
        foreach (self::TABLES as $table => $join) {
            $userlist->add_from_sql(
                'userid',
                "SELECT t.usermodified AS userid " . self::PAGES_SQL . " JOIN {" . $table . "} t ON $join
                  WHERE ctx.id = :contextid",
                self::params() + ['contextid' => $userlist->get_context()->id]
            );
        }
    }

    #[\Override]
    public static function export_mootimetertool_user_data(mootimeter_plugin_request_data $exportdata) {
        $page = $exportdata->get_page();
        if ($page->tool !== 'ranking') {
            return;
        }
        $ranking = new ranking();
        $userid = (int) $exportdata->get_user()->id;
        $items = $ranking->get_items($page);
        $suggested = [];
        foreach ($items as $item) {
            if (!empty($item->suggested) && (int) $item->usermodified === $userid) {
                $suggested[] = ['statement' => $item->text, 'timecreated' => transform::datetime((int) $item->timecreated)];
            }
        }
        $response = $ranking->get_responses($page)[$userid] ?? null;
        if (!$suggested && !$response) {
            return;
        }
        $path = array_merge($exportdata->get_subcontext(), [get_string('privacy:rankingpath', 'mootimetertool_ranking')]);
        $data = ['suggestions' => $suggested, 'ranking' => [], 'votes' => []];
        if ($response && $ranking->get_method($page) === ranking::METHOD_VOTES) {
            foreach ($response['values'] as $itemid => $value) {
                $data['votes'][] = ['statement' => $items[$itemid]->text, 'vote' => $value];
            }
        } else if ($response) {
            $data['ranking'] = array_map(fn(int $id): string => $items[$id]->text, $response['itemids']);
        }
        $data['timecreated'] = $response ? transform::datetime($response['timecreated']) : null;
        writer::with_context($exportdata->get_context())->export_data($path, (object) $data);
    }

    #[\Override]
    public static function delete_answers_for_context(mootimeter_plugin_request_data $requestdata) {
        $page = $requestdata->get_page();
        if ($page->tool === 'ranking') {
            $ranking = new ranking();
            $ranking->delete_all_answers($page);
            $ranking->delete_suggestions($page);
        }
    }

    #[\Override]
    public static function delete_answers_for_user($requestdata) {
        global $DB;

        $page = $requestdata->get_page();
        if ($page->tool !== 'ranking') {
            return;
        }
        $userid = (int) $requestdata->get_user()->id;
        (new ranking())->delete_answers($page, ['usermodified' => $userid]);
        // Others may have ranked the suggestions, they stay without author.
        $DB->set_field('mootimetertool_ranking_items', 'usermodified', 0, ['pageid' => $page->id, 'usermodified' => $userid]);
    }
}
