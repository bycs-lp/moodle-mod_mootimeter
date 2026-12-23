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

namespace mod_mootimeter;

use core\context\module as context_module;
use mod_mootimeter\local\access;

/**
 * Base class of the tool helpers each mootimetertool subplugin implements.
 *
 * @package     mod_mootimeter
 * @copyright   2023, ISB Bayern
 * @author      Peter Mayer <peter.mayer@isb.bayern.de>
 * @license     https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
abstract class toolhelper extends helper {
    /** @var int Number of users loaded with one query. */
    const USER_CHUNK_SIZE = 500;

    /**
     * Get the column of the answer table holding the answer.
     *
     * @return string
     */
    abstract public function get_answer_column(): string;

    /**
     * Get the answer table of the tool. The user is stored in the column usermodified.
     *
     * @return string
     */
    abstract public function get_answer_table(): string;

    /**
     * Delete the tool specific data of a page.
     *
     * @param \stdClass $page
     */
    abstract public function delete_page_tool(\stdClass $page): void;

    /**
     * Initialise a new page.
     *
     * @param \stdClass $page
     */
    abstract public function hook_after_new_page_created(\stdClass $page): void;

    /**
     * Get the short name of the tool, e.g. "quiz".
     *
     * @return string
     */
    public function get_toolname(): string {
        return preg_replace('/.*\\\\/', '', get_class($this));
    }

    /**
     * Get the ESM specifiers of the React components rendering the tool.
     *
     * Each component is mounted by mod_mootimeter with the props described in mod_mootimeter/lib/types.
     * The optional menu component adds tool specific buttons to the content menu of moderators.
     *
     * @return array with the keys content, settings, results, overview and menu (empty string for none)
     */
    public function get_react_components(): array {
        $prefix = '@moodle/lms/mootimetertool_' . $this->get_toolname() . '/';
        return [
            'content' => $prefix . 'content',
            'settings' => $prefix . 'settings',
            'results' => $prefix . 'results',
            'overview' => $prefix . 'overview',
            'menu' => '',
        ];
    }

    /**
     * Whether participants answer on pages of the tool.
     *
     * Pages of tools without answers, e.g. information slides, have no results, answer overview or submission state and
     * do not count for the completion. The methods about the answer table are never called for them.
     *
     * @return bool
     */
    public function supports_answers(): bool {
        return true;
    }

    /**
     * Get the SQL selecting who answered on pages of the tool.
     *
     * Tools storing contributions in several tables override this, e.g. to count votes as answers.
     *
     * @param int[] $pageids pages of this tool, not empty
     * @return array SQL returning the columns pageid and userid, possibly with duplicates, and its named parameters
     */
    public function get_respondents_sql(array $pageids): array {
        global $DB;

        [$insql, $params] = $DB->get_in_or_equal($pageids, SQL_PARAMS_NAMED, 'rpage');
        return ["SELECT pageid, usermodified AS userid FROM {" . $this->get_answer_table() . "} WHERE pageid $insql", $params];
    }

    /**
     * Delete answers of a page from the tables of the tool, the caller clears the caches and updates the completion.
     *
     * @param \stdClass $page
     * @param array $conditions additional conditions for the answer table, e.g. usermodified
     */
    public function delete_answer_records(\stdClass $page, array $conditions): void {
        global $DB;
        $DB->delete_records($this->get_answer_table(), ['pageid' => $page->id] + $conditions);
    }

    /**
     * Get the file areas of the tool.
     *
     * The files belong to the component mod_mootimeter with the page id as item id. mod_mootimeter serves them to users
     * who may view the page, deletes them with the page and includes them in backups.
     *
     * @return string[] names of the file areas, unique among all tools
     */
    public function get_file_areas(): array {
        return [];
    }

    /**
     * Get the pages of the tool a user answered.
     *
     * @param int[] $pageids pages of this tool
     * @param int $userid
     * @return int[]
     */
    public function get_answered_pageids(array $pageids, int $userid): array {
        global $DB;

        if (!$pageids || !$this->supports_answers()) {
            return [];
        }
        [$sql, $params] = $this->get_respondents_sql($pageids);
        $params['respondentid'] = $userid;
        return array_map('intval', $DB->get_fieldset_sql(
            "SELECT DISTINCT r.pageid FROM ($sql) r WHERE r.userid = :respondentid",
            $params
        ));
    }

    /**
     * Get the pages of the tool a user answered correctly. Tools without correct answers return none.
     *
     * @param int[] $pageids pages of this tool
     * @param int $userid
     * @return int[]
     */
    public function get_correct_pageids(array $pageids, int $userid): array {
        return [];
    }

    /**
     * Whether the tool lets participants answer, in addition to the common submission state of the page.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function is_submission_open_tool(\stdClass $page): bool {
        return true;
    }

    /**
     * React on a moderator opening the submission of a page, e.g. by undoing a tool specific closing.
     *
     * @param \stdClass $page
     */
    public function hook_submission_opened(\stdClass $page): void {
    }

    /**
     * Get the settings of the tool that describe the progress of a page instead of its configuration.
     *
     * Copied pages and pages of a reset course start without them.
     *
     * @param bool $withanswers whether the page keeps the answers of the participants
     * @return string[] names of the settings
     */
    public function get_state_settings(bool $withanswers): array {
        return [];
    }

    /**
     * Get the formatted texts of the tool that may contain links to be adjusted when an activity is restored.
     *
     * @return array[] list of [table, fields, name of the mapping of the records]
     */
    public function get_restore_decode_contents(): array {
        return [];
    }

    /**
     * Get the results of a page for the CSV download.
     *
     * Each section is written as a header row followed by its rows, sections are separated by an empty row.
     *
     * Only the answers of the participants the downloading user may see are included (separate groups).
     *
     * @param \stdClass $page
     * @param context_module $context
     * @param access $access access of the downloading user to the page
     * @return array list of sections with the keys columns (string[]) and rows (array[])
     */
    public function export_results_csv(\stdClass $page, context_module $context, access $access): array {
        return [];
    }

    /**
     * Whether the answers of a page are anonymous.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function is_anonymous(\stdClass $page): bool {
        return !empty(self::get_tool_config($page, 'anonymousmode'));
    }

    /**
     * Order the answers of an anonymous page so that neither the order nor the ids reveal when they were submitted.
     *
     * Otherwise the order could be matched with the completion times of the participants. The order is stable, so
     * pagination still works.
     *
     * @param \stdClass $page
     * @param array $items answers
     * @param \Closure $idof returns the id of an answer
     * @param string $salt changes the order, e.g. to get another order for each user
     * @return array the answers in a pseudo-random order
     */
    public function order_anonymously(\stdClass $page, array $items, \Closure $idof, string $salt = ''): array {
        $key = self::get_secret_key();
        $rank = fn($item): string => hash_hmac('sha256', $page->id . ':' . $salt . ':' . $idof($item), $key);
        usort($items, fn($a, $b): int => strcmp($rank($a), $rank($b)));
        return $items;
    }

    /**
     * Get the secret key of the site for pseudo-random orders and public ids.
     *
     * @return string
     */
    protected static function get_secret_key(): string {
        global $DB;

        $key = get_config('mod_mootimeter', 'anonymousorderkey');
        if ($key) {
            return $key;
        }
        // Public ids handed out with one key can not be resolved with another one, so the key is created only once.
        return self::with_lock('anonymousorderkey', function () use ($DB): string {
            $conditions = ['plugin' => 'mod_mootimeter', 'name' => 'anonymousorderkey'];
            $key = $DB->get_field('config_plugins', 'value', $conditions);
            if (!$key) {
                $key = random_string(32);
                set_config('anonymousorderkey', $key, 'mod_mootimeter');
            }
            return $key;
        });
    }

    /**
     * Get the public id of a record of a page, e.g. for participants who must not learn the order the records were
     * created in from their ids.
     *
     * @param \stdClass $page
     * @param int $id
     * @param string $kind kind of the record, gives records of different tables different public ids
     * @return int a positive id, unique among the records of the page in practice
     */
    public function get_public_id(\stdClass $page, int $id, string $kind): int {
        $hash = hash_hmac('sha256', $kind . ':' . $page->id . ':' . $id, self::get_secret_key());
        // 30 bits fit into the integers of JavaScript and of the REST API on every platform.
        return (int) hexdec(substr($hash, 0, 8)) % 0x3fffffff + 1;
    }

    /**
     * Get the id of the record with the given public id.
     *
     * @param \stdClass $page
     * @param int $publicid
     * @param int[] $ids the ids of all records of the page of this kind
     * @param string $kind
     * @return int the id, 0 if no record has the public id
     */
    public function resolve_public_id(\stdClass $page, int $publicid, array $ids, string $kind): int {
        foreach ($ids as $id) {
            if ($this->get_public_id($page, (int) $id, $kind) === $publicid) {
                return (int) $id;
            }
        }
        return 0;
    }

    /**
     * Get the id of a response or answer as exported: anonymous pages use public ids, the ids would reveal the order
     * of submission.
     *
     * @param \stdClass $page
     * @param int $id
     * @return int
     */
    public function export_response_id(\stdClass $page, int $id): int {
        return $this->is_anonymous($page) ? $this->get_public_id($page, $id, 'response') : $id;
    }

    /**
     * Get the names to show for the authors of answers, with one query per chunk of users.
     *
     * @param \stdClass $page
     * @param int[] $userids
     * @return string[] names keyed by user id, an empty string for users that do not exist anymore
     */
    public function get_participant_names(\stdClass $page, array $userids): array {
        global $DB;

        $userids = array_values(array_unique($userids));
        if (!empty(self::get_tool_config($page, 'anonymousmode'))) {
            return array_fill_keys($userids, get_string('anonymous_name', 'mod_mootimeter'));
        }

        $names = array_fill_keys($userids, '');
        $fields = 'id, ' . \core_user\fields::for_name()->get_sql('', false, '', '', false)->selects;
        foreach (array_chunk($userids, self::USER_CHUNK_SIZE) as $chunk) {
            foreach ($DB->get_records_list('user', 'id', $chunk, '', $fields) as $user) {
                $names[(int) $user->id] = fullname($user);
            }
        }
        return $names;
    }

    /**
     * Add the form definition for this subplugin to the reset userdata form.
     *
     * @param \MoodleQuickForm $mform The mform object to use
     */
    public function reset_course_form_definition(\MoodleQuickForm $mform): void {
        if (!$this->supports_answers()) {
            return;
        }
        $mform->addElement(
            'checkbox',
            'reset_mootimetertool_' . $this->get_toolname() . '_answers',
            get_string('resetuserdata', 'mod_mootimeter', get_string('pluginname', 'mootimetertool_' . $this->get_toolname()))
        );
    }

    /**
     * Defines the form defaults for the course reset form.
     *
     * @param \stdClass $course the course object
     * @return array the array of defaults
     */
    public function reset_course_form_defaults(\stdClass $course): array {
        if (!$this->supports_answers()) {
            return [];
        }
        return ['reset_mootimetertool_' . $this->get_toolname() . '_answers' => 1];
    }

    /**
     * Get all pages of this tool in a course.
     *
     * The course reset and similar maintenance tasks must reach every page, independent of the visibility of the
     * activities and pages for the current user.
     *
     * @param int $courseid
     * @return \stdClass[]
     */
    public function get_pages_in_course(int $courseid): array {
        global $DB;

        return $DB->get_records_sql(
            "SELECT p.*
               FROM {mootimeter_pages} p
               JOIN {mootimeter} m ON m.id = p.instance
              WHERE m.course = :courseid AND p.tool = :tool",
            ['courseid' => $courseid, 'tool' => $this->get_toolname()]
        );
    }

    /**
     * Delete the answers of all pages of this tool in a course.
     *
     * @param \stdClass $data The data from the mform submission
     * @return array array of associative arrays representing the status of the course reset
     */
    public function reset_userdata(\stdClass $data): array {
        foreach ($this->get_pages_in_course((int) $data->courseid) as $page) {
            $this->delete_all_answers($page);
        }
        // Pages without answers start again with open submissions.
        $this->open_submissions_in_course((int) $data->courseid, $this->get_toolname());

        $toolname = get_string('pluginname', 'mootimetertool_' . $this->get_toolname());
        return [
            [
                'component' => $toolname,
                'item' => get_string('resetuserdata', 'mod_mootimeter', $toolname),
                'error' => false,
            ],
        ];
    }
}
