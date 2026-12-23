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

use core\clock;
use core\di;
use core\exception\coding_exception;
use core\plugin_manager;
use core_cache\cache;
use core_course\cm_info;
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\forbidden_exception;
use mod_mootimeter\exception\not_found_exception;

/**
 * Pages, settings and answers of mootimeter activities.
 *
 * The methods do not check any capabilities, callers are responsible for the access control.
 *
 * @package     mod_mootimeter
 * @copyright   2023, ISB Bayern
 * @author      Peter Mayer <peter.mayer@isb.bayern.de>
 * @license     https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class helper {
    /** @var int Page is visible */
    const PAGE_VISIBLE = 1;
    /** @var int Page is unvisible */
    const PAGE_UNVISIBLE = 0;

    /** @var string Change identifier of the page list of an activity. */
    const CHANGE_PAGELIST = 'pagelist';
    /** @var string Change identifier of the settings of a page. */
    const CHANGE_SETTINGS = 'settings';
    /** @var string Change identifier of the answers of a page. */
    const CHANGE_ANSWERS = 'answers';

    /** @var string[] Settings holding whether the submission of a page is closed. */
    const SUBMISSION_STATE_SETTINGS = ['submissionclosed', 'closesat', 'countdownautostarted'];

    /** @var int Shortest countdown in seconds. */
    const COUNTDOWN_MIN = 5;
    /** @var int Longest countdown in seconds. */
    const COUNTDOWN_MAX = DAYSECS;

    /** @var int Maximum length of a question, the length of the column value of the settings. */
    const QUESTION_MAX_LENGTH = 1333;

    /** @var int Seconds to wait for a lock before the request is rejected as conflict. */
    const LOCK_TIMEOUT = 5;

    /** @var array|null Revisions to increase once the running transaction is committed, null outside of transactions. */
    private static ?array $deferredchanges = null;

    /** @var array Completions to recalculate once the running transaction is committed, see {@see self::transaction()}. */
    private static array $deferredcompletions = [];

    /** @var bool[] Locks held by this request, keyed by resource. */
    private static array $heldlocks = [];

    /**
     * Get the current time.
     *
     * @return int
     */
    protected static function now(): int {
        return di::get(clock::class)->time();
    }

    /**
     * Get the pages of an activity.
     *
     * @param int $instanceid
     * @param bool $onlyvisible Whether only the pages visible to participants are returned.
     * @return \stdClass[] ordered by the sort order
     */
    public function get_pages(int $instanceid, bool $onlyvisible = false): array {
        global $DB;

        $params = ['instance' => $instanceid];
        if ($onlyvisible) {
            $params['visible'] = self::PAGE_VISIBLE;
        }
        return $DB->get_records('mootimeter_pages', $params, 'sortorder ASC, id ASC');
    }

    /**
     * Get a page.
     *
     * @param int $pageid
     * @return \stdClass|null
     */
    public function get_page(int $pageid): ?\stdClass {
        global $DB;
        return $DB->get_record('mootimeter_pages', ['id' => $pageid]) ?: null;
    }

    /**
     * Require that a page still exists. Requests waiting for the lock of a page may find it deleted.
     *
     * @param \stdClass $page
     * @throws not_found_exception
     */
    public function require_page(\stdClass $page): void {
        global $DB;
        if (!$DB->record_exists('mootimeter_pages', ['id' => $page->id])) {
            throw new not_found_exception('pagenotfound', 'mod_mootimeter', $page->id);
        }
    }

    /**
     * Get the course module of an activity.
     *
     * @param int $instanceid
     * @return cm_info
     */
    public static function get_cm_by_instance(int $instanceid): cm_info {
        [, $cm] = get_course_and_cm_from_instance($instanceid, 'mootimeter');
        return $cm;
    }

    /**
     * Get the course module of the activity a page belongs to.
     *
     * @param \stdClass $page
     * @return cm_info
     */
    public static function get_cm_by_page(\stdClass $page): cm_info {
        return self::get_cm_by_instance((int) $page->instance);
    }

    /**
     * Get the tool helper of a tool.
     *
     * @param string $tool short name of the mootimetertool subplugin
     * @return toolhelper
     * @throws coding_exception if the tool is not installed
     */
    public static function get_toolhelper(string $tool): toolhelper {
        $tools = \core_component::get_plugin_list('mootimetertool');
        $classname = '\\mootimetertool_' . $tool . '\\' . $tool;
        if (!array_key_exists($tool, $tools) || !class_exists($classname)) {
            throw new coding_exception('Unknown mootimeter tool: ' . $tool);
        }
        return new $classname();
    }

    /**
     * Get the names of the installed tools.
     *
     * @return string[]
     */
    public static function get_installed_tools(): array {
        return array_keys(plugin_manager::instance()->get_installed_plugins('mootimetertool'));
    }

    /**
     * Create a page.
     *
     * @param cm_info $cm
     * @param string $tool
     * @return \stdClass the new page
     */
    public function create_page(cm_info $cm, string $tool): \stdClass {
        global $DB;

        $toolhelper = self::get_toolhelper($tool);
        // Pages created or moved at the same time would get the same sort order.
        $page = self::with_lock(self::instance_lock_key((int) $cm->instance), function () use ($DB, $cm, $tool): \stdClass {
            $maxsortorder = $DB->get_field_sql(
                "SELECT MAX(sortorder) FROM {mootimeter_pages} WHERE instance = :instance",
                ['instance' => $cm->instance]
            );
            $visible = get_config('mod_mootimeter', 'default_new_page_visibility');
            $page = (object) [
                'instance' => $cm->instance,
                'tool' => $tool,
                'visible' => $visible ? self::PAGE_VISIBLE : self::PAGE_UNVISIBLE,
                // Deleting pages leaves gaps, so the number of pages could collide with an existing sort order.
                'sortorder' => $maxsortorder === null ? 0 : (int) $maxsortorder + 1,
                'timecreated' => self::now(),
                'timemodified' => self::now(),
            ];
            $page->id = $DB->insert_record('mootimeter_pages', $page);
            return $page;
        });

        $toolhelper->hook_after_new_page_created($page);
        $this->notify_data_changed((int) $cm->instance, self::CHANGE_PAGELIST);
        if ((int) $page->visible === self::PAGE_VISIBLE) {
            $this->queue_completion_recalculation((int) $cm->instance);
        }

        return $page;
    }

    /**
     * Show or hide a page for participants.
     *
     * @param \stdClass $page
     * @param bool $visible
     */
    public function set_page_visibility(\stdClass $page, bool $visible): void {
        global $DB;

        $page->visible = $visible ? self::PAGE_VISIBLE : self::PAGE_UNVISIBLE;
        $page->timemodified = self::now();
        $DB->update_record('mootimeter_pages', $page);
        $this->notify_data_changed((int) $page->instance, self::CHANGE_PAGELIST);
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        // Only visible pages count for the completion.
        $this->queue_completion_recalculation((int) $page->instance);
    }

    /**
     * Move a page to another position.
     *
     * Callers inside a transaction acquire {@see self::instance_lock_key()} before the transaction, so the lock is held
     * until the commit.
     *
     * @param \stdClass $page
     * @param int $position zero based position in the list of all pages of the activity
     */
    public function move_page(\stdClass $page, int $position): void {
        self::with_lock(self::instance_lock_key((int) $page->instance), fn() => $this->move_page_locked($page, $position));
    }

    /**
     * Move a page to another position, see {@see self::move_page()}.
     *
     * @param \stdClass $page
     * @param int $position
     */
    private function move_page_locked(\stdClass $page, int $position): void {
        global $DB;

        $pages = array_values(array_filter($this->get_pages($page->instance), fn($other) => $other->id != $page->id));
        $position = max(0, min($position, count($pages)));
        array_splice($pages, $position, 0, [$page]);

        $transaction = $DB->start_delegated_transaction();
        foreach ($pages as $sortorder => $record) {
            if ((int) $record->sortorder !== $sortorder) {
                $DB->update_record('mootimeter_pages', (object) [
                    'id' => $record->id,
                    'sortorder' => $sortorder,
                    'timemodified' => self::now(),
                ]);
            }
        }
        $transaction->allow_commit();

        $page->sortorder = $position;
        $this->notify_data_changed((int) $page->instance, self::CHANGE_PAGELIST);
    }

    /**
     * Delete a page with its settings and answers.
     *
     * @param \stdClass $page
     */
    public function delete_page(\stdClass $page): void {
        global $DB;

        $toolhelper = self::get_toolhelper($page->tool);
        // Under the lock of the page, an answer submitted at the same time must not be left behind.
        self::with_lock(self::page_lock_key((int) $page->id), function () use ($DB, $toolhelper, $page): void {
            $this->transaction(function () use ($DB, $toolhelper, $page): void {
                $toolhelper->delete_page_tool($page);
                $DB->delete_records('mootimeter_tool_settings', ['pageid' => $page->id]);
                $DB->delete_records('mootimeter_pages', ['id' => $page->id]);
            });
            self::forget_tool_configs((int) $page->id);
        });

        if ($fileareas = $toolhelper->get_file_areas()) {
            $contextid = \core\context\module::instance(self::get_cm_by_page($page)->id)->id;
            $fs = get_file_storage();
            foreach ($fileareas as $filearea) {
                $fs->delete_area_files($contextid, 'mod_mootimeter', $filearea, $page->id);
            }
        }

        $this->clear_caches($page->id);
        $this->notify_data_changed((int) $page->instance, self::CHANGE_PAGELIST);
        $this->queue_completion_recalculation((int) $page->instance);
    }

    /**
     * Store a setting of a page.
     *
     * Storing the current value again changes nothing, so the clients do not reload their data.
     *
     * @param \stdClass $page
     * @param string $name
     * @param string $value
     */
    public function set_tool_config(\stdClass $page, string $name, string $value): void {
        global $DB;

        $conditions = ['tool' => $page->tool, 'pageid' => $page->id, 'name' => $name];
        $record = $DB->get_record('mootimeter_tool_settings', $conditions);
        if ($record && (string) $record->value === $value) {
            return;
        }
        if ($record) {
            $DB->update_record('mootimeter_tool_settings', (object) [
                'id' => $record->id,
                'value' => $value,
                'timemodified' => self::now(),
            ]);
        } else {
            try {
                $DB->insert_record('mootimeter_tool_settings', (object) ($conditions + [
                    'value' => $value,
                    'timemodified' => self::now(),
                ]));
            } catch (\dml_write_exception $exception) {
                // A concurrent request stored the setting first, the unique index rejected the second insert.
                $record = $DB->get_record('mootimeter_tool_settings', $conditions, 'id', MUST_EXIST);
                $DB->update_record('mootimeter_tool_settings', (object) [
                    'id' => $record->id,
                    'value' => $value,
                    'timemodified' => self::now(),
                ]);
            }
        }

        self::forget_tool_configs((int) $page->id);
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        if ($name === 'question') {
            // The page list shows the question.
            $this->notify_data_changed((int) $page->instance, self::CHANGE_PAGELIST);
        }
    }

    /**
     * Get all settings of a page, cached for the request.
     *
     * @param int $pageid
     * @return string[] values keyed by name
     */
    protected static function get_page_configs(int $pageid): array {
        global $DB;

        $cache = cache::make('mod_mootimeter', 'toolsettings');
        $settings = $cache->get($pageid);
        if ($settings === false) {
            $settings = array_map(
                'strval',
                $DB->get_records_menu('mootimeter_tool_settings', ['pageid' => $pageid], '', 'name, value')
            );
            $cache->set($pageid, $settings);
        }
        return $settings;
    }

    /**
     * Load the settings of several pages with one query into the request cache.
     *
     * @param int[] $pageids
     */
    public static function preload_tool_configs(array $pageids): void {
        global $DB;

        $cache = cache::make('mod_mootimeter', 'toolsettings');
        $missing = array_values(array_filter(array_map('intval', $pageids), fn(int $pageid): bool => !$cache->has($pageid)));
        foreach (array_chunk($missing, 500) as $chunk) {
            $settings = array_fill_keys($chunk, []);
            $rs = $DB->get_recordset_list('mootimeter_tool_settings', 'pageid', $chunk, '', 'id, pageid, name, value');
            foreach ($rs as $record) {
                $settings[(int) $record->pageid][$record->name] = (string) $record->value;
            }
            $rs->close();
            $cache->set_many($settings);
        }
    }

    /**
     * Forget the cached settings of pages after they changed.
     *
     * @param int ...$pageids
     */
    protected static function forget_tool_configs(int ...$pageids): void {
        cache::make('mod_mootimeter', 'toolsettings')->delete_many($pageids);
    }

    /**
     * Get a setting of a page.
     *
     * All settings of a page are loaded with one query and cached for the request.
     *
     * @param \stdClass|int $pageorid
     * @param string $name
     * @param string $default returned if the setting is not stored
     * @return string
     */
    public static function get_tool_config(\stdClass|int $pageorid, string $name, string $default = ''): string {
        $pageid = (int) (is_object($pageorid) ? $pageorid->id : $pageorid);
        return self::get_page_configs($pageid)[$name] ?? $default;
    }

    /**
     * Get a setting of several pages with one query.
     *
     * @param int[] $pageids
     * @param string $name
     * @return string[] values keyed by page id, pages without the setting are missing
     */
    public static function get_tool_configs(array $pageids, string $name): array {
        global $DB;

        // Activities without pages are valid, get_in_or_equal() does not accept an empty list.
        if (!$pageids) {
            return [];
        }
        [$insql, $params] = $DB->get_in_or_equal($pageids, SQL_PARAMS_NAMED);
        $params['name'] = $name;
        return $DB->get_records_select_menu(
            'mootimeter_tool_settings',
            "pageid $insql AND name = :name",
            $params,
            '',
            'pageid, value'
        );
    }

    /**
     * Whether a page has answers.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function has_answers(\stdClass $page): bool {
        global $DB;

        $toolhelper = self::get_toolhelper($page->tool);
        return $toolhelper->supports_answers() && $DB->record_exists($toolhelper->get_answer_table(), ['pageid' => $page->id]);
    }

    /**
     * Store answers of the current user.
     *
     * With $updateexisting the previous answers of the user are replaced, otherwise the answers are added.
     *
     * @param string $table
     * @param \stdClass[] $records answer records with pageid and the answer column
     * @param bool $updateexisting
     * @return int[] ids of the stored answers
     * @throws coding_exception if a record has no page id
     */
    public function store_answer(string $table, array $records, bool $updateexisting = false): array {
        global $DB, $USER;

        if (!$records || empty(reset($records)->pageid)) {
            throw new coding_exception('Answers must belong to a page.');
        }
        $pageid = (int) reset($records)->pageid;

        // Concurrent submissions of the same user, e.g. from two tabs, must not both delete and insert.
        $lock = self::page_lock_key($pageid);
        $answerids = self::with_lock($lock, function () use ($DB, $USER, $table, $records, $pageid, $updateexisting): array {
            $answerids = [];
            $this->transaction(function () use ($DB, $USER, $table, $records, $pageid, $updateexisting, &$answerids): void {
                if ($updateexisting) {
                    $DB->delete_records($table, ['pageid' => $pageid, 'usermodified' => $USER->id]);
                }
                foreach ($records as $record) {
                    $record->usermodified = $USER->id;
                    $record->timecreated = $record->timecreated ?? self::now();
                    // Not modified yet, 0 keeps the column usable with GREATEST().
                    $record->timemodified = 0;
                    $answerids[] = $DB->insert_record($table, $record);
                }
            });
            return $answerids;
        });

        $this->clear_caches($pageid);
        $this->notify_data_changed($pageid, self::CHANGE_ANSWERS);
        $this->update_completion((int) $this->get_page($pageid)->instance, (int) $USER->id);
        return $answerids;
    }

    /**
     * Delete all answers of a page.
     *
     * @param \stdClass $page
     */
    public function delete_all_answers(\stdClass $page): void {
        $this->delete_answers($page, []);
    }

    /**
     * Delete answers of a page matching the conditions.
     *
     * With the condition usermodified only the completion of this user is recalculated, otherwise the one of all users.
     *
     * @param \stdClass $page
     * @param array $conditions additional conditions for the answer table
     */
    public function delete_answers(\stdClass $page, array $conditions): void {
        $toolhelper = self::get_toolhelper($page->tool);
        if (!$toolhelper->supports_answers()) {
            return;
        }
        self::with_lock(self::page_lock_key((int) $page->id), fn() => $this->transaction(
            function () use ($toolhelper, $page, $conditions): void {
                $toolhelper->delete_answer_records($page, $conditions);
                $this->notify_answers_changed($page, (int) ($conditions['usermodified'] ?? 0));
                if (isset($conditions['usermodified'])) {
                    $this->update_completion((int) $page->instance, (int) $conditions['usermodified']);
                } else {
                    $this->queue_completion_recalculation((int) $page->instance);
                }
            }
        ));
        $this->clear_caches((int) $page->id);
    }

    /**
     * Get the answers of a user on a page, keyed by the answer column.
     *
     * @param string $table
     * @param int $pageid
     * @param string $answercolumn
     * @param int $userid
     * @return \stdClass[]
     */
    public function get_user_answers(string $table, int $pageid, string $answercolumn, int $userid): array {
        $useranswers = [];
        foreach ($this->get_answers($table, $pageid) as $answer) {
            if ((int) $answer->usermodified === $userid) {
                $useranswers[$answer->{$answercolumn}] = $answer;
            }
        }
        return $useranswers;
    }

    /**
     * Get all answers of a page, cached.
     *
     * @param string $table
     * @param int $pageid
     * @return \stdClass[] keyed by id
     */
    public function get_answers(string $table, int $pageid): array {
        global $DB;

        $cache = cache::make('mod_mootimeter', 'answers');
        $cachekey = $this->get_answers_cache_key('answers', $pageid);
        $records = $cache->get($cachekey);
        if ($records === false) {
            $records = $DB->get_records($table, ['pageid' => $pageid], 'id ASC');
            $cache->set($cachekey, $records);
        }
        return $records;
    }

    /**
     * Count the answers of a page grouped by the answer column, cached.
     *
     * @param string $table
     * @param int $pageid
     * @param string $answercolumn
     * @return int[] answer => count
     */
    public function get_answers_grouped(string $table, int $pageid, string $answercolumn): array {
        global $DB;

        $cache = cache::make('mod_mootimeter', 'answers');
        $cachekey = $this->get_answers_cache_key('cnt', $pageid);
        $counts = $cache->get($cachekey);
        if ($counts === false) {
            $sql = "SELECT $answercolumn AS answer, COUNT(*) AS cnt
                      FROM {" . $table . "}
                     WHERE pageid = :pageid
                  GROUP BY $answercolumn";
            $counts = array_map('intval', $DB->get_records_sql_menu($sql, ['pageid' => $pageid]));
            $cache->set($cachekey, $counts);
        }
        return $counts;
    }

    /**
     * Remember that data changed. Clients compare the revisions to reload changed data.
     *
     * Within {@see self::transaction()} the revision is increased after the commit, so clients never reload before the
     * change is visible.
     *
     * @param int $id instance id for the page list, page id otherwise
     * @param string $identifier one of the CHANGE_ constants
     */
    public function notify_data_changed(int $id, string $identifier): void {
        if (self::$deferredchanges !== null) {
            self::$deferredchanges[$identifier . '_' . $id] = [$id, $identifier];
            return;
        }
        $cache = cache::make('mod_mootimeter', 'lastupdated');
        $key = 'lastupdate_' . $identifier . '_' . $id;
        // Milliseconds, so that clients notice several changes within the same second. The revision always increases,
        // also for concurrent changes on several web servers within the same millisecond.
        self::with_lock('revision_' . $identifier . '_' . $id, function () use ($cache, $key): void {
            $cache->set($key, max((int) di::get(clock::class)->now()->format('Uv'), (int) $cache->get($key) + 1));
        });
    }

    /**
     * Remember that existing answers changed.
     *
     * Participants do not reload their page for every answer, so answers changed or deleted by somebody else count as a
     * change of the settings, which every client reloads.
     *
     * @param \stdClass $page
     * @param int $userid the author of the answers, 0 for several authors
     */
    public function notify_answers_changed(\stdClass $page, int $userid): void {
        global $USER;

        $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
        if ($userid !== (int) $USER->id) {
            $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        }
    }

    /**
     * Get the revision of data.
     *
     * Without a stored revision, e.g. after the caches have been purged, 0 is returned for every request until the data
     * changes, so the clients reload the data once instead of with every poll.
     *
     * @param int $id instance id for the page list, page id otherwise
     * @param string $identifier one of the CHANGE_ constants
     * @return int
     */
    public function get_data_changed(int $id, string $identifier): int {
        return (int) cache::make('mod_mootimeter', 'lastupdated')->get('lastupdate_' . $identifier . '_' . $id);
    }

    /**
     * Get the key of cached answer data of a page.
     *
     * The key contains the revision of the answers, so data a concurrent request read before the answers changed is
     * stored under an outdated key and never returned again.
     *
     * @param string $prefix kind of the cached data
     * @param int $pageid
     * @return string
     */
    protected function get_answers_cache_key(string $prefix, int $pageid): string {
        return $prefix . '_' . $pageid . '_' . $this->get_data_changed($pageid, self::CHANGE_ANSWERS);
    }

    /**
     * Run database changes in a transaction and increase the revisions of the changed data after the commit.
     *
     * @param callable $callback
     * @return mixed the result of the callback
     */
    public function transaction(callable $callback): mixed {
        global $DB;

        $outer = self::$deferredchanges === null;
        if ($outer) {
            self::$deferredchanges = [];
            self::$deferredcompletions = [];
        }
        $transaction = $DB->start_delegated_transaction();
        try {
            $result = $callback();
            $transaction->allow_commit();
        } catch (\Throwable $exception) {
            if ($outer) {
                self::$deferredchanges = null;
                self::$deferredcompletions = [];
            }
            if ($transaction->is_disposed()) {
                // The commit itself failed, the transaction has been disposed already.
                throw $exception;
            }
            $transaction->rollback($exception);
        }
        if ($outer) {
            $changes = self::$deferredchanges;
            self::$deferredchanges = null;
            foreach ($changes as [$id, $identifier]) {
                $this->notify_data_changed($id, $identifier);
            }
            // Calculated after the revisions increased, otherwise the calculation reads the cached answers before the change.
            $completions = self::$deferredcompletions;
            self::$deferredcompletions = [];
            foreach ($completions as [$instanceid, $userid]) {
                $this->update_completion($instanceid, $userid);
            }
        }
        return $result;
    }

    /**
     * Run a callback while holding a lock, e.g. to check a limit and store an answer without a concurrent request.
     *
     * A lock already held by this request is not acquired again, so locked methods can call each other.
     *
     * @param string $resource name of the lock
     * @param callable $callback
     * @return mixed the result of the callback
     * @throws conflict_exception if the lock is not available in time
     */
    public static function with_lock(string $resource, callable $callback): mixed {
        if (isset(self::$heldlocks[$resource])) {
            return $callback();
        }
        $lock = \core\lock\lock_config::get_lock_factory('mod_mootimeter')->get_lock($resource, self::LOCK_TIMEOUT);
        if (!$lock) {
            throw new conflict_exception('busy', 'mod_mootimeter');
        }
        self::$heldlocks[$resource] = true;
        if (str_starts_with($resource, 'page_')) {
            // Another request may have changed the settings while this one waited, the checks must see the new values.
            self::forget_tool_configs((int) substr($resource, 5));
        }
        try {
            return $callback();
        } finally {
            unset(self::$heldlocks[$resource]);
            $lock->release();
        }
    }

    /**
     * Get the name of the lock of a page.
     *
     * The lock serialises all writes to a page: answers of participants (limits, one answer per user), changes of
     * moderators (statements, options, settings, anonymous mode) and the submission state. Writes are short, so even
     * a class submitting at once waits only milliseconds.
     *
     * @param int $pageid
     * @return string
     */
    public static function page_lock_key(int $pageid): string {
        return 'page_' . $pageid;
    }

    /**
     * Get the name of the lock of the page list of an activity.
     *
     * The lock serialises changes of the order of the pages, which read and write the sort order of all pages. It is
     * acquired before the lock of a page.
     *
     * @param int $instanceid id of the mootimeter instance
     * @return string
     */
    public static function instance_lock_key(int $instanceid): string {
        return 'instance_' . $instanceid;
    }

    /**
     * Whether the current user may see the results of a page.
     *
     * With the automatic publication the results are visible once the submission is closed, also after a countdown
     * expired without any request in between.
     *
     * @param \stdClass $page
     * @param bool $ismoderator
     * @return bool
     */
    public function can_view_results(\stdClass $page, bool $ismoderator): bool {
        if ($ismoderator || !empty(self::get_tool_config($page, 'showonteacherpermission'))) {
            return true;
        }
        return !empty(self::get_tool_config($page, 'autopublishresults')) && !$this->is_submission_open($page);
    }

    /**
     * Whether answers can be submitted to a page.
     *
     * The state is derived from the stored settings and the current time, so an expired countdown closes the
     * submission without any write.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function is_submission_open(\stdClass $page): bool {
        if (!empty(self::get_tool_config($page, 'submissionclosed'))) {
            return false;
        }
        $closesat = (int) self::get_tool_config($page, 'closesat', '0');
        if ($closesat && $closesat <= self::now()) {
            return false;
        }
        return self::get_toolhelper($page->tool)->is_submission_open_tool($page);
    }

    /**
     * Require that the current user can submit answers to a page.
     *
     * All guests share one user account, their answers would overwrite each other and every guest could change or
     * delete the answers of all other guests. So guests can view pages, but not answer.
     *
     * @param \stdClass $page
     * @throws forbidden_exception if the current user is a guest
     * @throws not_found_exception if the page has been deleted meanwhile, e.g. while waiting for its lock
     * @throws conflict_exception if the submission is closed
     */
    public function require_submission_open(\stdClass $page): void {
        if (isguestuser()) {
            throw new forbidden_exception('guestsarenotallowed', 'error');
        }
        $this->require_page($page);
        if (!$this->is_submission_open($page)) {
            throw new conflict_exception('submissionclosed', 'mod_mootimeter');
        }
    }

    /**
     * Get the end of the running countdown of a page.
     *
     * @param \stdClass $page
     * @return int timestamp, 0 if no countdown is running
     */
    public function get_countdown_end(\stdClass $page): int {
        $closesat = (int) self::get_tool_config($page, 'closesat', '0');
        if (!empty(self::get_tool_config($page, 'submissionclosed')) || $closesat <= self::now()) {
            return 0;
        }
        return $closesat;
    }

    /**
     * Set the pages of a tool in all activities of a course back to their initial state, e.g. with open submissions.
     *
     * @param int $courseid
     * @param string $tool
     */
    public function open_submissions_in_course(int $courseid, string $tool): void {
        global $DB;

        $names = array_merge(self::SUBMISSION_STATE_SETTINGS, self::get_toolhelper($tool)->get_state_settings(false));
        [$insql, $params] = $DB->get_in_or_equal($names, SQL_PARAMS_NAMED);
        $pageids = $DB->get_fieldset_sql(
            "SELECT p.id
               FROM {mootimeter_pages} p
               JOIN {mootimeter} m ON m.id = p.instance
              WHERE m.course = :courseid AND p.tool = :tool",
            ['courseid' => $courseid, 'tool' => $tool]
        );
        foreach (array_chunk($pageids, 500) as $chunk) {
            [$pagesql, $pageparams] = $DB->get_in_or_equal($chunk, SQL_PARAMS_NAMED, 'page');
            $DB->delete_records_select('mootimeter_tool_settings', "pageid $pagesql AND name $insql", $pageparams + $params);
            self::forget_tool_configs(...array_map('intval', $chunk));
            foreach ($chunk as $pageid) {
                $this->notify_data_changed((int) $pageid, self::CHANGE_SETTINGS);
            }
        }
    }

    /**
     * Change the submission state of a page while holding the lock of the page, in one transaction.
     *
     * Participants start the default countdown while moderators open or close the submission, the lock keeps a
     * participant from opening a submission a moderator has just closed.
     *
     * @param \stdClass $page
     * @param callable $change
     * @return mixed the result of the change
     */
    protected function change_submission_state(\stdClass $page, callable $change): mixed {
        return self::with_lock(self::page_lock_key((int) $page->id), function () use ($page, $change) {
            // Another request may have changed the state while this one waited for the lock.
            self::forget_tool_configs((int) $page->id);
            return $this->transaction($change);
        });
    }

    /**
     * Open or close the submission of a page. Both stop a running countdown.
     *
     * @param \stdClass $page
     * @param bool $open
     */
    public function set_submission_open(\stdClass $page, bool $open): void {
        $this->change_submission_state($page, fn() => $this->apply_submission_open($page, $open));
    }

    /**
     * Open or close the submission of a page, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param bool $open
     */
    protected function apply_submission_open(\stdClass $page, bool $open): void {
        // Once the submission is controlled, the default countdown must not start anymore.
        $this->set_tool_config($page, 'countdownautostarted', '1');
        $this->set_tool_config($page, 'submissionclosed', $open ? '0' : '1');
        $this->set_tool_config($page, 'closesat', '0');
        if ($open) {
            self::get_toolhelper($page->tool)->hook_submission_opened($page);
        }
        // Correct answers only count for the completion while the submission is closed.
        $this->queue_completion_recalculation((int) $page->instance);
    }

    /**
     * Open the submission of a page and close it automatically after the given duration.
     *
     * @param \stdClass $page
     * @param int $seconds
     */
    public function start_countdown(\stdClass $page, int $seconds): void {
        $this->change_submission_state($page, fn() => $this->apply_countdown_start($page, $seconds));
    }

    /**
     * Start a countdown, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param int $seconds
     */
    protected function apply_countdown_start(\stdClass $page, int $seconds): void {
        $this->apply_submission_open($page, true);
        $this->set_tool_config($page, 'closesat', (string) (self::now() + $seconds));
        // The countdown closes the submission without any request, the completion is recalculated then.
        $this->queue_completion_recalculation((int) $page->instance, self::now() + $seconds);
    }

    /**
     * Stop the countdown of a page, the submission stays open.
     *
     * @param \stdClass $page
     */
    public function cancel_countdown(\stdClass $page): void {
        $this->change_submission_state($page, function () use ($page): void {
            $this->set_tool_config($page, 'countdownautostarted', '1');
            $this->set_tool_config($page, 'closesat', '0');
        });
    }

    /**
     * Get the countdown that starts when the first participant shows the page.
     *
     * @param \stdClass $page
     * @return int seconds, 0 for none
     */
    public function get_default_countdown(\stdClass $page): int {
        return (int) self::get_tool_config($page, 'countdowndefault', '0');
    }

    /**
     * Whether the default countdown of a page waits for the first participant.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function is_default_countdown_armed(\stdClass $page): bool {
        return $this->get_default_countdown($page) && empty(self::get_tool_config($page, 'countdownautostarted'))
            && $this->is_submission_open($page) && !$this->get_countdown_end($page);
    }

    /**
     * Set the countdown that starts when the first participant shows the page. It starts again after a change.
     *
     * @param \stdClass $page
     * @param int $seconds 0 for none
     */
    public function set_default_countdown(\stdClass $page, int $seconds): void {
        $this->change_submission_state($page, function () use ($page, $seconds): void {
            $this->set_tool_config($page, 'countdowndefault', (string) $seconds);
            $this->set_tool_config($page, 'countdownautostarted', '0');
        });
    }

    /**
     * Start the default countdown of a page, unless it already started or the submission is controlled otherwise.
     *
     * Called when a participant shows the page, so the countdown starts with the first participant.
     *
     * @param \stdClass $page
     * @return bool whether the countdown has been started
     */
    public function start_default_countdown(\stdClass $page): bool {
        if (!$this->is_default_countdown_armed($page)) {
            return false;
        }
        return $this->change_submission_state($page, function () use ($page): bool {
            if (!$this->is_default_countdown_armed($page)) {
                return false;
            }
            $this->apply_countdown_start($page, $this->get_default_countdown($page));
            return true;
        });
    }

    /**
     * Extend the running countdown of a page.
     *
     * @param \stdClass $page
     * @param int $seconds
     * @throws conflict_exception if no countdown is running
     */
    public function extend_countdown(\stdClass $page, int $seconds): void {
        $this->change_submission_state($page, function () use ($page, $seconds): void {
            $end = $this->get_countdown_end($page);
            if (!$end) {
                throw new conflict_exception('nocountdown', 'mod_mootimeter');
            }
            $closesat = min($end + $seconds, self::now() + self::COUNTDOWN_MAX);
            $this->set_tool_config($page, 'closesat', (string) $closesat);
            $this->queue_completion_recalculation((int) $page->instance, $closesat);
        });
    }

    /**
     * Get the ids of the users who answered on a page, cached.
     *
     * @param \stdClass $page
     * @return int[]
     */
    public function get_answering_userids(\stdClass $page): array {
        global $DB;

        $cache = cache::make('mod_mootimeter', 'answers');
        $cachekey = $this->get_answers_cache_key('users', (int) $page->id);
        $userids = $cache->get($cachekey);
        if ($userids === false) {
            $userids = [];
            $toolhelper = self::get_toolhelper($page->tool);
            if ($toolhelper->supports_answers()) {
                [$sql, $params] = $toolhelper->get_respondents_sql([(int) $page->id]);
                $userids = array_map('intval', $DB->get_fieldset_sql("SELECT DISTINCT r.userid FROM ($sql) r", $params));
            }
            $cache->set($cachekey, $userids);
        }
        return $userids;
    }

    /**
     * Whether the activity tracks the completion with at least one custom rule of mootimeter.
     *
     * @param cm_info $cm
     * @return bool
     */
    protected static function uses_custom_completion(cm_info $cm): bool {
        if ((int) $cm->completion !== COMPLETION_TRACKING_AUTOMATIC) {
            return false;
        }
        return (bool) array_filter($cm->customdata['customcompletionrules'] ?? []);
    }

    /**
     * Recalculate the completion of a user after the answers of the user changed.
     *
     * Within {@see self::transaction()} the calculation runs after the commit and the increase of the revisions.
     *
     * @param int $instanceid
     * @param int $userid
     */
    public function update_completion(int $instanceid, int $userid): void {
        global $CFG;

        if (self::$deferredchanges !== null) {
            self::$deferredcompletions[$instanceid . '_' . $userid] = [$instanceid, $userid];
            return;
        }
        $cm = self::get_cm_by_instance($instanceid);
        if (!self::uses_custom_completion($cm)) {
            return;
        }
        require_once($CFG->libdir . '/completionlib.php');
        (new \completion_info($cm->get_course()))->update_state($cm, COMPLETION_UNKNOWN, $userid);
    }

    /**
     * Recalculate the completion of all participants in the background after changes affecting everybody.
     *
     * @param int $instanceid
     * @param int $runat time to run the recalculation, 0 for as soon as possible
     */
    public function queue_completion_recalculation(int $instanceid, int $runat = 0): void {
        $cm = self::get_cm_by_instance($instanceid);
        if (self::uses_custom_completion($cm)) {
            \mod_mootimeter\task\recalculate_completion::queue((int) $cm->id, $runat);
        }
    }

    /**
     * Invalidate the cached answers of a page by increasing the revision of its answers.
     *
     * @param int $pageid
     */
    public function clear_caches(int $pageid): void {
        $this->notify_data_changed($pageid, self::CHANGE_ANSWERS);
    }
}
