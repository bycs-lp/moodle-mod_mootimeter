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

namespace mootimetertool_ranking;

use core\context\module as context_module;
use core\param;
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\not_found_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\local\access;
use mod_mootimeter\route\api_util;

/**
 * Ranking pages: participants bring statements into an order, either by sorting them or by voting them up and down.
 *
 * The statements are either written by the moderators or collected from the participants in a first phase. When
 * sorting, the order of the list can be the correct order the rankings are compared with.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class ranking extends \mod_mootimeter\toolhelper {
    /** @var string The moderators write the statements. */
    const SOURCE_TEACHER = 'teacher';
    /** @var string The participants suggest the statements in a first phase. */
    const SOURCE_PARTICIPANTS = 'participants';

    /** @var string Phase in which participants suggest statements. */
    const PHASE_COLLECT = 'collect';
    /** @var string Phase in which participants rank the statements. */
    const PHASE_RANK = 'rank';

    /** @var string Participants sort all statements. */
    const METHOD_ORDER = 'order';
    /** @var string Participants vote statements up and down. */
    const METHOD_VOTES = 'votes';

    /** @var int Default number of up and down votes per participant. */
    const DEFAULT_VOTES = 3;

    /** @var int Maximum number of statements of a page. */
    const MAX_ITEMS = 50;
    /** @var int Maximum length of a statement. */
    const MAX_LENGTH = 255;
    /** @var int Default number of suggestions per participant. */
    const DEFAULT_ITEMS_PER_USER = 3;

    #[\Override]
    public function get_answer_column(): string {
        return 'value';
    }

    #[\Override]
    public function get_answer_table(): string {
        return 'mootimetertool_ranking_answers';
    }

    #[\Override]
    public function hook_after_new_page_created(\stdClass $page): void {
    }

    #[\Override]
    public function get_state_settings(bool $withanswers): array {
        // Without the suggestions of the participants a page starts collecting them again.
        return $withanswers ? [] : ['phase'];
    }

    #[\Override]
    public function delete_page_tool(\stdClass $page): void {
        global $DB;
        $DB->delete_records('mootimetertool_ranking_answers', ['pageid' => $page->id]);
        $DB->delete_records('mootimetertool_ranking_items', ['pageid' => $page->id]);
    }

    #[\Override]
    public function reset_userdata(\stdClass $data): array {
        $status = parent::reset_userdata($data);
        // The suggestions of the participants are user data as well, the pages start collecting again.
        foreach ($this->get_pages_in_course((int) $data->courseid) as $page) {
            self::with_lock(self::page_lock_key((int) $page->id), fn() => $this->delete_suggestions($page));
        }
        return $status;
    }

    /**
     * Delete the statements suggested by participants and start collecting again. The caller deletes the rankings.
     *
     * @param \stdClass $page
     */
    public function delete_suggestions(\stdClass $page): void {
        global $DB;

        $this->transaction(function () use ($DB, $page): void {
            $DB->delete_records('mootimetertool_ranking_items', ['pageid' => $page->id, 'suggested' => 1]);
            if ($this->get_source($page) === self::SOURCE_PARTICIPANTS) {
                $this->set_tool_config($page, 'phase', self::PHASE_COLLECT);
            }
            $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        });
    }

    /**
     * Get who writes the statements of a page.
     *
     * @param \stdClass $page
     * @return string one of the SOURCE_ constants
     */
    public function get_source(\stdClass $page): string {
        $source = self::get_tool_config($page, 'source');
        return $source === self::SOURCE_PARTICIPANTS ? self::SOURCE_PARTICIPANTS : self::SOURCE_TEACHER;
    }

    /**
     * Get the phase of a page. Pages with statements of the moderators are always ranked.
     *
     * @param \stdClass $page
     * @return string one of the PHASE_ constants
     */
    public function get_phase(\stdClass $page): string {
        if ($this->get_source($page) === self::SOURCE_TEACHER) {
            return self::PHASE_RANK;
        }
        $phase = self::get_tool_config($page, 'phase', self::PHASE_COLLECT);
        return $phase === self::PHASE_RANK ? self::PHASE_RANK : self::PHASE_COLLECT;
    }

    /**
     * Get how participants rank the statements.
     *
     * @param \stdClass $page
     * @return string one of the METHOD_ constants
     */
    public function get_method(\stdClass $page): string {
        return self::get_tool_config($page, 'method') === self::METHOD_VOTES ? self::METHOD_VOTES : self::METHOD_ORDER;
    }

    /**
     * Whether the order of the list is the correct order. Only sorted rankings can be correct.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function uses_correct_order(\stdClass $page): bool {
        return $this->get_method($page) === self::METHOD_ORDER && !empty(self::get_tool_config($page, 'usecorrectorder'));
    }

    /**
     * Get the number of up and down votes of a participant, 0 for unlimited.
     *
     * @param \stdClass $page
     * @return int[] with the keys 1 (up votes) and -1 (down votes)
     */
    public function get_vote_limits(\stdClass $page): array {
        return [
            1 => max(0, (int) self::get_tool_config($page, 'upvotesperuser', (string) self::DEFAULT_VOTES)),
            -1 => max(0, (int) self::get_tool_config($page, 'downvotesperuser', (string) self::DEFAULT_VOTES)),
        ];
    }

    /**
     * Whether participants may vote for the statements they suggested.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function allows_own_votes(\stdClass $page): bool {
        return !empty(self::get_tool_config($page, 'allowownvotes'));
    }

    /**
     * Whether participants see the scores of the statements while voting.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function shows_scores(\stdClass $page): bool {
        return !empty(self::get_tool_config($page, 'showscores'));
    }

    /**
     * Get the maximum number of statements a participant may suggest, 0 for unlimited.
     *
     * @param \stdClass $page
     * @return int
     */
    public function get_items_per_user(\stdClass $page): int {
        return max(0, (int) self::get_tool_config($page, 'itemsperuser', (string) self::DEFAULT_ITEMS_PER_USER));
    }

    /**
     * Change the settings of a page.
     *
     * @param \stdClass $page
     * @param array $settings with the optional keys method, source, phase, useCorrectOrder, itemsPerUser, upvotesPerUser,
     *                        downvotesPerUser, showScores and allowOwnVotes
     * @throws conflict_exception if the method, the source or the phase change while rankings exist
     */
    public function update_settings(\stdClass $page, array $settings): void {
        if (array_key_exists('method', $settings)) {
            $method = $settings['method'] === self::METHOD_VOTES ? self::METHOD_VOTES : self::METHOD_ORDER;
            if ($method !== $this->get_method($page)) {
                if ($this->has_answers($page)) {
                    throw new conflict_exception('itemslocked', 'mootimetertool_ranking');
                }
                $this->set_tool_config($page, 'method', $method);
                $this->queue_completion_recalculation((int) $page->instance);
            }
        }
        foreach (['upvotesPerUser' => 'upvotesperuser', 'downvotesPerUser' => 'downvotesperuser'] as $key => $name) {
            if (array_key_exists($key, $settings)) {
                $this->set_tool_config($page, $name, (string) max(0, (int) $settings[$key]));
            }
        }
        if (array_key_exists('showScores', $settings)) {
            $this->set_tool_config($page, 'showscores', $settings['showScores'] ? '1' : '0');
        }
        if (array_key_exists('allowOwnVotes', $settings)) {
            $this->set_tool_config($page, 'allowownvotes', $settings['allowOwnVotes'] ? '1' : '0');
        }
        $source = $settings['source'] ?? $this->get_source($page);
        $source = $source === self::SOURCE_PARTICIPANTS ? self::SOURCE_PARTICIPANTS : self::SOURCE_TEACHER;
        $phase = ($settings['phase'] ?? null) === self::PHASE_RANK ? self::PHASE_RANK : self::PHASE_COLLECT;
        $phasechanged = array_key_exists('phase', $settings) && $source === self::SOURCE_PARTICIPANTS
            && $phase !== $this->get_phase($page);
        if (($source !== $this->get_source($page) || $phasechanged) && $this->has_answers($page)) {
            // The rankings would not match the statements anymore.
            throw new conflict_exception('itemslocked', 'mootimetertool_ranking');
        }
        if ($source !== $this->get_source($page)) {
            $this->set_tool_config($page, 'source', $source);
        }
        if ($phasechanged) {
            $this->set_tool_config($page, 'phase', $phase);
        }
        if (array_key_exists('itemsPerUser', $settings)) {
            $this->set_tool_config($page, 'itemsperuser', (string) max(0, (int) $settings['itemsPerUser']));
        }
        $usecorrectorder = (bool) ($settings['useCorrectOrder'] ?? $this->uses_correct_order($page));
        if ($usecorrectorder !== $this->uses_correct_order($page)) {
            $this->set_tool_config($page, 'usecorrectorder', $usecorrectorder ? '1' : '0');
            $this->queue_completion_recalculation((int) $page->instance);
        }
    }

    /**
     * Get the statements of a page in the order of the list.
     *
     * @param \stdClass $page
     * @return \stdClass[] keyed by id
     */
    public function get_items(\stdClass $page): array {
        global $DB;
        return $DB->get_records('mootimetertool_ranking_items', ['pageid' => $page->id], 'sortorder ASC, id ASC');
    }

    /**
     * Get the statements of a page the current user may see.
     *
     * In separate groups, statements suggested by participants of other groups are left out. Statements of moderators
     * are shared by all groups.
     *
     * @param \stdClass $page
     * @param access|null $access null for all statements
     * @return \stdClass[] keyed by id, in the order of the list
     */
    public function get_visible_items(\stdClass $page, ?access $access): array {
        $items = $this->get_items($page);
        if (!$access || $access->get_visible_userids() === null) {
            return $items;
        }
        $suggested = array_filter($items, fn(\stdClass $item): bool => !empty($item->suggested));
        $visible = $access->filter_visible($suggested, fn(\stdClass $item): int => (int) $item->usermodified);
        return array_filter($items, fn(\stdClass $item): bool => empty($item->suggested) || isset($visible[$item->id]));
    }

    /**
     * Restrict responses to the visible statements. Sorted rankings are renumbered, so the places refer to the
     * visible list; votes keep their values. Responses without any visible statement are left out entirely, otherwise
     * the name and time of a hidden submission would show up.
     *
     * @param \stdClass $page
     * @param array[] $responses see {@see self::get_responses()}
     * @param \stdClass[] $visible visible statements keyed by id
     * @return array[] the responses, keys are preserved
     */
    protected function restrict_responses(\stdClass $page, array $responses, array $visible): array {
        $sorted = $this->get_method($page) === self::METHOD_ORDER;
        $restricted = array_map(function (array $response) use ($visible, $sorted): array {
            $response['itemids'] = array_values(array_filter($response['itemids'], fn(int $id): bool => isset($visible[$id])));
            if ($sorted) {
                $response['values'] = [];
                foreach ($response['itemids'] as $index => $id) {
                    $response['values'][$id] = $index + 1;
                }
            } else {
                $response['values'] = array_intersect_key($response['values'], $visible);
            }
            return $response;
        }, $responses);
        return array_filter($restricted, fn(array $response): bool => (bool) $response['itemids']);
    }

    /**
     * Get a statement of a page.
     *
     * @param \stdClass $page
     * @param int $itemid
     * @return \stdClass
     * @throws not_found_exception
     */
    public function get_item(\stdClass $page, int $itemid): \stdClass {
        return $this->get_items($page)[$itemid] ?? throw new not_found_exception('itemnotfound', 'mootimetertool_ranking', $itemid);
    }

    /**
     * Get the id of a statement as known to the current user.
     *
     * Participants get public ids: the database ids follow the order the statements were written in, which usually is
     * the correct order.
     *
     * @param access $access
     * @param int $itemid
     * @return int
     */
    public function export_item_id(access $access, int $itemid): int {
        return $access->ismoderator ? $itemid : $this->get_public_id($access->get_page(), $itemid, 'rankingitem');
    }

    /**
     * Get the database id of a statement from the id known to the current user.
     *
     * @param access $access
     * @param int $id id from a request of the current user
     * @return int the database id, 0 if the page has no such statement
     */
    public function resolve_item_id(access $access, int $id): int {
        return $this->resolve_item_ids($access, [$id])[0];
    }

    /**
     * Get the database ids of statements from the ids known to the current user, loading the statements once.
     *
     * @param access $access
     * @param int[] $ids ids from a request of the current user
     * @return int[] the database ids in the same order, 0 for ids the page has no visible statement for
     */
    public function resolve_item_ids(access $access, array $ids): array {
        $page = $access->get_page();
        $itemids = array_map('intval', array_keys($this->get_visible_items($page, $access)));
        $known = array_combine(array_map(fn(int $itemid): int => $this->export_item_id($access, $itemid), $itemids), $itemids);
        return array_map(fn($id): int => $known[(int) $id] ?? 0, array_values($ids));
    }

    /**
     * Get a statement of a page by the id known to the current user.
     *
     * @param access $access
     * @param int $id
     * @return \stdClass
     * @throws not_found_exception
     */
    public function get_item_for(access $access, int $id): \stdClass {
        $itemid = $this->resolve_item_id($access, $id);
        if (!$itemid) {
            throw new not_found_exception('itemnotfound', 'mootimetertool_ranking', $id);
        }
        return $this->get_item($access->get_page(), $itemid);
    }

    /**
     * Clean the text of a statement.
     *
     * @param mixed $text
     * @param string $field name of the field for the validation error
     * @return string
     * @throws validation_exception if the text is empty or too long
     */
    protected function clean_text(mixed $text, string $field): string {
        $text = trim(param::TEXT->clean((string) $text));
        $error = null;
        if ($text === '') {
            $error = 'emptyitem';
        } else if (\core_text::strlen($text) > self::MAX_LENGTH) {
            $error = 'itemtoolong';
        }
        if ($error) {
            throw new validation_exception($error, 'mootimetertool_ranking', self::MAX_LENGTH, [
                ['field' => $field, 'message' => get_string($error, 'mootimetertool_ranking', self::MAX_LENGTH)],
            ]);
        }
        return $text;
    }

    /**
     * Replace the statements of a page as a moderator.
     *
     * Once rankings exist, only the texts can be changed: statements can not be added, removed or reordered.
     *
     * @param \stdClass $page
     * @param array[] $items in the new order, with the key text and the key id for existing statements
     * @throws validation_exception|conflict_exception
     */
    public function replace_items(\stdClass $page, array $items): void {
        global $DB, $USER;

        $existing = $this->get_items($page);
        if (count($items) > self::MAX_ITEMS) {
            throw new validation_exception('toomanyitems', 'mootimetertool_ranking', self::MAX_ITEMS, [
                ['field' => 'items', 'message' => get_string('toomanyitems', 'mootimetertool_ranking', self::MAX_ITEMS)],
            ]);
        }
        $records = [];
        foreach (array_values($items) as $index => $item) {
            $id = (int) ($item['id'] ?? 0);
            if ($id && !isset($existing[$id])) {
                throw new validation_exception('itemnotfound', 'mootimetertool_ranking', $id, [
                    ['field' => "items[$index].id", 'message' => get_string('itemnotfound', 'mootimetertool_ranking', $id)],
                ]);
            }
            $records[] = (object) [
                'id' => $id,
                'pageid' => $page->id,
                'sortorder' => $index,
                'text' => $this->clean_text($item['text'] ?? '', "items[$index].text"),
                'timemodified' => self::now(),
            ];
        }
        $structurechanged = array_column($records, 'id') !== array_map('intval', array_keys($existing));
        if ($structurechanged && $this->has_answers($page)) {
            throw new conflict_exception('itemslocked', 'mootimetertool_ranking');
        }

        $removed = array_diff(array_keys($existing), array_column($records, 'id'));
        $transaction = $DB->start_delegated_transaction();
        foreach ($records as $record) {
            if ($record->id) {
                $DB->update_record('mootimetertool_ranking_items', $record);
            } else {
                unset($record->id);
                $record->usermodified = $USER->id;
                $record->suggested = 0;
                $record->timecreated = self::now();
                $DB->insert_record('mootimetertool_ranking_items', $record);
            }
        }
        if ($removed) {
            [$insql, $params] = $DB->get_in_or_equal($removed, SQL_PARAMS_NAMED);
            $DB->delete_records_select('mootimetertool_ranking_items', "id $insql", $params);
        }
        $transaction->allow_commit();
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
    }

    /**
     * Add a statement as a moderator at the end of the list.
     *
     * @param \stdClass $page
     * @param string $text
     * @param access|null $access access of the moderator, null for all groups
     * @return \stdClass the new statement
     * @throws conflict_exception|validation_exception
     */
    public function add_item(\stdClass $page, string $text, ?access $access = null): \stdClass {
        global $USER;

        if ($this->has_answers($page)) {
            throw new conflict_exception('itemslocked', 'mootimetertool_ranking');
        }
        return $this->insert_item($page, $this->clean_text($text, 'text'), (int) $USER->id, false, $access);
    }

    /**
     * Correct the text of a statement as a moderator. This is possible also once rankings exist.
     *
     * @param \stdClass $page
     * @param \stdClass $item
     * @param string $text
     * @return \stdClass the changed statement
     * @throws validation_exception
     */
    public function update_item(\stdClass $page, \stdClass $item, string $text): \stdClass {
        global $DB;

        $text = $this->clean_text($text, 'text');
        if ($text === (string) $item->text) {
            return $item;
        }
        $DB->update_record('mootimetertool_ranking_items', (object) [
            'id' => $item->id,
            'text' => $text,
            'timemodified' => self::now(),
        ]);
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
        return $this->get_item($page, (int) $item->id);
    }

    /**
     * Store a new statement at the end of the list.
     *
     * @param \stdClass $page
     * @param string $text the cleaned text
     * @param int $userid the author
     * @param bool $suggested whether a participant suggested the statement
     * @param access|null $access access of the author, duplicates are only checked among the statements visible to them
     * @return \stdClass
     */
    protected function insert_item(\stdClass $page, string $text, int $userid, bool $suggested, ?access $access): \stdClass {
        global $DB;

        $items = $this->get_items($page);
        if (count($items) >= self::MAX_ITEMS) {
            throw new conflict_exception('toomanyitems', 'mootimetertool_ranking', self::MAX_ITEMS);
        }
        // Suggestions of other groups stay hidden, the same text may be suggested in each group.
        $visible = $this->get_visible_items($page, $access);
        $texts = array_map(fn(\stdClass $item): string => \core_text::strtolower($item->text), $visible);
        if (in_array(\core_text::strtolower($text), $texts, true)) {
            throw new conflict_exception('duplicateitem', 'mootimetertool_ranking');
        }
        $id = $DB->insert_record('mootimetertool_ranking_items', (object) [
            'pageid' => $page->id,
            'usermodified' => $userid,
            'suggested' => $suggested ? 1 : 0,
            'text' => $text,
            'sortorder' => $items ? (int) max(array_column($items, 'sortorder')) + 1 : 0,
            'timecreated' => self::now(),
            'timemodified' => self::now(),
        ]);
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        return $this->get_item($page, (int) $id);
    }

    /**
     * Suggest a statement as a participant in the collection phase.
     *
     * @param \stdClass $page
     * @param string $text
     * @param access|null $access access of the participant, null for all groups
     * @return \stdClass the new statement
     * @throws conflict_exception|validation_exception
     */
    public function suggest_item(\stdClass $page, string $text, ?access $access = null): \stdClass {
        global $USER;

        $this->require_submission_open($page);
        if ($this->get_phase($page) !== self::PHASE_COLLECT) {
            throw new conflict_exception('notcollecting', 'mootimetertool_ranking');
        }
        $text = $this->clean_text($text, 'text');
        $own = array_filter(
            $this->get_items($page),
            fn(\stdClass $item): bool => !empty($item->suggested) && (int) $item->usermodified === (int) $USER->id
        );
        $limit = $this->get_items_per_user($page);
        if ($limit && count($own) >= $limit) {
            throw new conflict_exception('toomanysuggestions', 'mootimetertool_ranking', $limit);
        }
        return $this->insert_item($page, $text, (int) $USER->id, true, $access);
    }

    /**
     * Delete a statement. Participants delete their own suggestions in the collection phase.
     *
     * @param \stdClass $page
     * @param \stdClass $item
     * @throws conflict_exception if rankings exist
     */
    public function delete_item(\stdClass $page, \stdClass $item): void {
        global $DB;

        self::with_lock(self::page_lock_key((int) $page->id), function () use ($DB, $page, $item): void {
            if ($this->has_answers($page)) {
                throw new conflict_exception('itemslocked', 'mootimetertool_ranking');
            }
            $this->transaction(function () use ($DB, $item): void {
                // A ranking submitted at the same time must not refer to the deleted statement.
                $DB->delete_records('mootimetertool_ranking_answers', ['itemid' => $item->id]);
                $DB->delete_records('mootimetertool_ranking_items', ['id' => $item->id]);
            });
        });
        $this->clear_caches((int) $page->id);
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
    }

    /**
     * Store the ranking of the current user, replacing the previous one.
     *
     * @param \stdClass $page
     * @param int[] $itemids all statements of the page the user may see, the first one on the first place
     * @param access|null $access access of the current user, null to require all statements
     * @return array the stored response, see {@see self::get_responses()}
     * @throws conflict_exception|validation_exception
     */
    public function submit_response(\stdClass $page, array $itemids, ?access $access = null): array {
        // Statements or options deleted at the same time must not invalidate the checked submission.
        return self::with_lock(
            self::page_lock_key((int) $page->id),
            fn(): array => $this->submit_response_locked($page, $itemids, $access),
        );
    }

    /**
     * Validate and store a submission, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param array $itemids
     * @param access|null $access
     * @return array the stored response
     */
    protected function submit_response_locked(\stdClass $page, array $itemids, ?access $access): array {
        global $USER;

        $this->require_ranking_open($page, self::METHOD_ORDER);
        $itemids = array_map('intval', array_values($itemids));
        $expected = array_map('intval', array_keys($this->get_visible_items($page, $access)));
        $sorted = $itemids;
        sort($sorted);
        sort($expected);
        if (!$expected || $sorted !== $expected) {
            throw new validation_exception('incompleteranking', 'mootimetertool_ranking', null, [
                ['field' => 'itemIds', 'message' => get_string('incompleteranking', 'mootimetertool_ranking')],
            ]);
        }

        $records = [];
        foreach ($itemids as $index => $itemid) {
            $records[] = (object) ['pageid' => $page->id, 'itemid' => $itemid, 'value' => $index + 1];
        }
        $this->store_answer('mootimetertool_ranking_answers', $records, true);
        // A statement deleted at the same time removed the ranking again.
        return $this->get_responses($page)[(int) $USER->id]
            ?? throw new conflict_exception('itemslocked', 'mootimetertool_ranking');
    }

    /**
     * Require that the current user can rank the page with the given method.
     *
     * @param \stdClass $page
     * @param string $method one of the METHOD_ constants
     * @throws conflict_exception
     */
    protected function require_ranking_open(\stdClass $page, string $method): void {
        $this->require_submission_open($page);
        if ($this->get_phase($page) !== self::PHASE_RANK) {
            throw new conflict_exception('notranking', 'mootimetertool_ranking');
        }
        if ($this->get_method($page) !== $method) {
            throw new conflict_exception('wrongmethod', 'mootimetertool_ranking');
        }
    }

    /**
     * Set the vote of the current user for a statement.
     *
     * @param \stdClass $page
     * @param \stdClass $item
     * @param int $value 1 for up, -1 for down, 0 to withdraw the vote
     * @param bool $ismoderator moderators may always vote for their own statements
     * @throws conflict_exception|validation_exception
     */
    public function vote(\stdClass $page, \stdClass $item, int $value, bool $ismoderator = false): void {
        // The checks run while holding the lock, so the moderator can not change the state in between.
        self::with_lock(
            self::page_lock_key((int) $page->id),
            function () use ($page, $item, $value, $ismoderator): void {
                $this->vote_locked($page, $item, $value, $ismoderator);
            },
        );
    }

    /**
     * See {@see self::vote()}, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param \stdClass $item
     * @param int $value 1 for up, -1 for down, 0 to withdraw the vote
     * @param bool $ismoderator moderators may always vote for their own statements
     * @throws conflict_exception|validation_exception
     */
    protected function vote_locked(\stdClass $page, \stdClass $item, int $value, bool $ismoderator = false): void {
        global $DB, $USER;

        // The statement may have been deleted while the request waited for the lock.
        $item = $this->get_item($page, (int) $item->id);
        $this->require_ranking_open($page, self::METHOD_VOTES);
        if (!in_array($value, [-1, 0, 1], true)) {
            throw new validation_exception('invalidvote', 'mootimetertool_ranking', null, [
                ['field' => 'value', 'message' => get_string('invalidvote', 'mootimetertool_ranking')],
            ]);
        }
        $own = !empty($item->suggested) && (int) $item->usermodified === (int) $USER->id;
        if ($own && !$ismoderator && !$this->allows_own_votes($page)) {
            throw new conflict_exception('ownitem', 'mootimetertool_ranking');
        }
        // Votes of the same user in parallel requests must neither exceed the limit nor insert the vote twice.
        $lock = self::page_lock_key((int) $page->id);
        self::with_lock($lock, function () use ($DB, $USER, $page, $item, $value): void {
            $own = $DB->get_records_menu(
                'mootimetertool_ranking_answers',
                ['pageid' => $page->id, 'usermodified' => $USER->id],
                '',
                'itemid, value'
            );
            $limit = $this->get_vote_limits($page)[$value] ?? 0;
            unset($own[(int) $item->id]);
            $used = count(array_keys(array_map('intval', $own), $value, true));
            if ($value && $limit && $used >= $limit) {
                throw new conflict_exception($value > 0 ? 'noupvotesleft' : 'nodownvotesleft', 'mootimetertool_ranking');
            }

            $conditions = ['itemid' => $item->id, 'usermodified' => $USER->id];
            $record = $DB->get_record('mootimetertool_ranking_answers', $conditions);
            if ($value === 0) {
                $DB->delete_records('mootimetertool_ranking_answers', $conditions);
            } else if ($record) {
                $DB->update_record('mootimetertool_ranking_answers', (object) [
                    'id' => $record->id,
                    'value' => $value,
                    'timemodified' => self::now(),
                ]);
            } else {
                $DB->insert_record('mootimetertool_ranking_answers', (object) ($conditions + [
                    'pageid' => $page->id,
                    'value' => $value,
                    'timecreated' => self::now(),
                    'timemodified' => 0,
                ]));
            }
        });
        $this->clear_caches((int) $page->id);
        $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
        $this->update_completion((int) $page->instance, (int) $USER->id);
    }

    /**
     * Get the rankings of a page grouped by participant.
     *
     * @param \stdClass $page
     * @return array[] keyed by user id, with the keys id (of the first answer, it identifies the response without revealing
     *                 the participant), userid, timecreated, values (place or vote by statement id) and itemids (sorted:
     *                 in the order of the ranking, voted: up votes first)
     */
    public function get_responses(\stdClass $page): array {
        $responses = [];
        $items = $this->get_items($page);
        foreach ($this->get_answers('mootimetertool_ranking_answers', $page->id) as $answer) {
            if (!isset($items[$answer->itemid])) {
                // The statement has been deleted while the ranking was submitted.
                continue;
            }
            $userid = (int) $answer->usermodified;
            $responses[$userid] ??= [
                'id' => (int) $answer->id,
                'userid' => $userid,
                'timecreated' => (int) $answer->timecreated,
                'values' => [],
            ];
            $responses[$userid]['values'][(int) $answer->itemid] = (int) $answer->value;
        }
        $votes = $this->get_method($page) === self::METHOD_VOTES;
        foreach ($responses as $userid => $response) {
            $values = $response['values'];
            $votes ? arsort($values) : asort($values);
            $responses[$userid]['itemids'] = array_keys($values);
        }
        return $responses;
    }

    /**
     * Get a response.
     *
     * @param \stdClass $page
     * @param int $responseid
     * @return array see {@see self::get_responses()}
     * @throws not_found_exception
     */
    public function get_response(\stdClass $page, int $responseid): array {
        foreach ($this->get_responses($page) as $response) {
            if ($this->export_response_id($page, $response['id']) === $responseid) {
                return $response;
            }
        }
        throw new not_found_exception('responsenotfound', 'mootimetertool_ranking', $responseid);
    }

    /**
     * Delete the ranking of a response.
     *
     * @param \stdClass $page
     * @param array $response see {@see self::get_responses()}
     */
    public function delete_response(\stdClass $page, array $response): void {
        $this->delete_answers($page, ['usermodified' => $response['userid']]);
    }

    /**
     * Count the statements a ranking puts on the correct place.
     *
     * @param int[] $itemids the ranking
     * @param int[] $correct the correct order
     * @return int
     */
    public static function count_correct(array $itemids, array $correct): int {
        return count(array_intersect_assoc(array_values($itemids), array_values($correct)));
    }

    #[\Override]
    public function get_correct_pageids(array $pageids, int $userid): array {
        $correct = [];
        foreach ($pageids as $pageid) {
            $page = $this->get_page($pageid);
            if (!$this->uses_correct_order($page)) {
                continue;
            }
            $response = $this->get_responses($page)[$userid] ?? null;
            $solution = array_map('intval', array_keys($this->get_items($page)));
            if ($response && $solution && $response['itemids'] === $solution) {
                $correct[] = $pageid;
            }
        }
        return $correct;
    }

    /**
     * Export a statement.
     *
     * @param \stdClass $item
     * @param access $access
     * @return array
     */
    public function export_item(\stdClass $item, access $access): array {
        global $USER;
        return [
            'id' => $this->export_item_id($access, (int) $item->id),
            // Moderators edit the stored text, participants get it filtered without markup, e.g. for labels.
            'text' => $access->ismoderator
                ? (string) $item->text
                : self::format_text_plain((string) $item->text, $access->context),
            'textHtml' => format_string((string) $item->text, true, ['context' => $access->context]),
            'suggested' => !empty($item->suggested),
            'isOwn' => !empty($item->suggested) && (int) $item->usermodified === (int) $USER->id,
        ];
    }

    /**
     * Apply the filters to the text of a statement, for labels and downloads.
     *
     * @param string $text
     * @param context_module $context
     * @return string plain text, not escaped
     */
    protected static function format_text_plain(string $text, context_module $context): string {
        return format_string($text, true, ['context' => $context, 'escape' => false]);
    }

    /**
     * Export the settings, the statements and the own ranking or votes.
     *
     * Moderators get the statements in the order of the list. Participants get them in the collection phase in the
     * order of suggestion, in the ranking phase in their own ranking or, before they ranked, in a pseudo-random order
     * of their own, so neither the list nor the correct order influences them.
     *
     * @param access $access access to the page
     * @return array
     */
    public function export_page_data(access $access): array {
        global $USER;

        $page = $access->get_page();
        $phase = $this->get_phase($page);
        $method = $this->get_method($page);
        $items = $this->get_visible_items($page, $access);
        $response = $this->get_responses($page)[(int) $USER->id] ?? null;
        $own = $method === self::METHOD_ORDER ? array_values(array_filter(
            $response['itemids'] ?? [],
            fn(int $id): bool => isset($items[$id])
        )) : [];
        if (!$access->ismoderator && $phase === self::PHASE_RANK) {
            if ($own) {
                $items = array_map(fn(int $id): \stdClass => $items[$id], $own);
            } else {
                $items = $this->order_anonymously($page, $items, fn(\stdClass $item): int => (int) $item->id, (string) $USER->id);
            }
        } else if (!$access->ismoderator) {
            usort($items, fn(\stdClass $a, \stdClass $b): int => $a->id <=> $b->id);
        }
        $suggested = count(array_filter($this->get_items($page), fn(\stdClass $item): bool => !empty($item->suggested)
            && (int) $item->usermodified === (int) $USER->id));
        $limit = $this->get_items_per_user($page);
        $votelimits = $this->get_vote_limits($page);
        $ownvotes = $method === self::METHOD_VOTES ? $response['values'] ?? [] : [];
        $votesleft = fn(int $value): ?int => $votelimits[$value]
            ? max(0, $votelimits[$value] - count(array_keys($ownvotes, $value, true)))
            : null;
        $scores = $method === self::METHOD_VOTES && ($access->ismoderator || $this->shows_scores($page))
            ? $this->get_scores($page, $access)
            : null;

        return [
            'pageId' => (int) $page->id,
            'method' => $method,
            'source' => $this->get_source($page),
            'phase' => $phase,
            'useCorrectOrder' => $this->uses_correct_order($page),
            'itemsPerUser' => $limit,
            'suggestionsLeft' => $limit ? max(0, $limit - $suggested) : null,
            'upvotesPerUser' => $votelimits[1],
            'downvotesPerUser' => $votelimits[-1],
            'upvotesLeft' => $votesleft(1),
            'downvotesLeft' => $votesleft(-1),
            'showScores' => $this->shows_scores($page),
            'allowOwnVotes' => $this->allows_own_votes($page),
            'items' => array_values(array_map(fn(\stdClass $item): array => $this->export_item($item, $access) + [
                'myVote' => $ownvotes[(int) $item->id] ?? 0,
                'score' => $scores === null ? null : $scores[(int) $item->id]['score'],
            ], $items)),
            'ownRanking' => array_map(fn(int $id): int => $this->export_item_id($access, $id), $own),
        ];
    }

    /**
     * Export responses, loading the names of the participants at once.
     *
     * Participants only learn how many statements they placed correctly once they may see the results, otherwise
     * submitting again and again would reveal the correct order.
     *
     * @param access $access access to the page
     * @param array[] $responses see {@see self::get_responses()}
     * @return array[]
     */
    public function export_responses(access $access, array $responses): array {
        global $USER;

        $page = $access->get_page();
        $names = $this->get_participant_names($page, array_column($responses, 'userid'));
        // The time of anonymous rankings could be matched with the completion times of the participants.
        $anonymous = $this->is_anonymous($page);
        $revealcorrect = $this->uses_correct_order($page) && $this->can_view_results($page, $access->ismoderator);
        // In separate groups the statements suggested in other groups stay hidden, also inside the responses.
        $visible = $this->get_visible_items($page, $access);
        $solution = $revealcorrect ? array_map('intval', array_keys($visible)) : null;
        $exportid = fn(int $itemid): int => $this->export_item_id($access, $itemid);
        // Authors keep their whole ranking, also after changing the group.
        $all = $this->get_items($page);
        $restricted = [];
        foreach ($responses as $key => $response) {
            $restricted += $this->restrict_responses(
                $page,
                [$key => $response],
                $response['userid'] === (int) $USER->id ? $all : $visible
            );
        }
        $responses = $restricted;
        return array_map(fn(array $response): array => [
            'id' => $this->export_response_id($page, $response['id']),
            'fullName' => $names[$response['userid']],
            'itemIds' => array_map($exportid, $response['itemids']),
            'votes' => array_map(
                fn(int $itemid, int $value): array => ['itemId' => $exportid($itemid), 'value' => $value],
                array_keys($response['values']),
                array_values($response['values'])
            ),
            'correctCount' => $solution === null ? null : self::count_correct($response['itemids'], $solution),
            'createdAt' => $anonymous ? null : api_util::format_datetime($response['timecreated']),
            'createdAtText' => $anonymous ? null : api_util::format_userdate($response['timecreated']),
        ], array_values($responses));
    }

    /**
     * Count the votes of the statements of a page.
     *
     * @param \stdClass $page
     * @param access|null $access counts only the votes the user may see, null for all votes
     * @return array[] keyed by statement id, with the keys up, down and score (up minus down)
     */
    public function get_scores(\stdClass $page, ?access $access = null): array {
        $scores = array_fill_keys(array_keys($this->get_visible_items($page, $access)), ['up' => 0, 'down' => 0, 'score' => 0]);
        $answers = $this->get_answers('mootimetertool_ranking_answers', $page->id);
        if ($access) {
            $answers = $access->filter_visible($answers, fn(\stdClass $answer): int => (int) $answer->usermodified);
        }
        foreach ($answers as $answer) {
            if (isset($scores[$answer->itemid])) {
                $scores[$answer->itemid][(int) $answer->value > 0 ? 'up' : 'down']++;
                $scores[$answer->itemid]['score'] += (int) $answer->value;
            }
        }
        return $scores;
    }

    /**
     * Calculate the result of the group.
     *
     * Sorted statements are ordered by their average place, voted ones by their score.
     *
     * @param \stdClass $page
     * @param access|null $access counts only the rankings the user may see, null for all rankings
     * @return array with the keys items (in the order of the group ranking, each with id, text, averagePosition, count,
     *               correctPosition, correctCount, up, down and score), responses and fullyCorrect (null without correct
     *               order)
     */
    public function calculate_results(\stdClass $page, ?access $access = null): array {
        $responses = $this->get_responses($page);
        if ($access) {
            $responses = $access->filter_visible($responses, fn(array $response): int => $response['userid']);
        }
        $items = $this->get_visible_items($page, $access);
        // A participant of several groups may have ranked statements of a group the user does not see, rankings of
        // hidden statements only are not counted.
        $responses = $this->restrict_responses($page, $responses, $items);
        if ($this->get_method($page) === self::METHOD_VOTES) {
            $result = [];
            foreach ($this->get_scores($page, $access) as $id => $score) {
                $result[] = [
                    'id' => (int) $id,
                    'text' => (string) $items[$id]->text,
                    'averagePosition' => null,
                    'count' => $score['up'] + $score['down'],
                    'correctPosition' => null,
                    'correctCount' => null,
                ] + $score;
            }
            // Ties keep the order of the list.
            usort($result, fn(array $a, array $b): int => $b['score'] <=> $a['score']);
            return ['items' => $result, 'responses' => count($responses), 'fullyCorrect' => null];
        }

        $solution = $this->uses_correct_order($page) ? array_map('intval', array_keys($items)) : null;
        $positions = array_fill_keys(array_keys($items), []);
        $fullycorrect = 0;
        foreach ($responses as $response) {
            foreach ($response['itemids'] as $index => $itemid) {
                $positions[$itemid][] = $index + 1;
            }
            if ($solution !== null && $response['itemids'] === $solution) {
                $fullycorrect++;
            }
        }

        $result = [];
        $index = 0;
        foreach ($items as $id => $item) {
            $count = count($positions[$id]);
            $result[] = [
                'id' => (int) $id,
                'text' => (string) $item->text,
                'averagePosition' => $count ? round(array_sum($positions[$id]) / $count, 2) : null,
                'count' => $count,
                'correctPosition' => $solution === null ? null : $index + 1,
                'correctCount' => $solution === null ? null : count(array_keys($positions[$id], $index + 1, true)),
                'up' => null,
                'down' => null,
                'score' => null,
            ];
            $index++;
        }
        // Statements without rankings come last, ties keep the order of the list.
        usort($result, fn(array $a, array $b): int => [$a['averagePosition'] === null, $a['averagePosition']]
            <=> [$b['averagePosition'] === null, $b['averagePosition']]);

        return [
            'items' => $result,
            'responses' => count($responses),
            'fullyCorrect' => $solution === null ? null : $fullycorrect,
        ];
    }

    /**
     * Export the result of the group, if the current user may see the results.
     *
     * @param access $access access to the page
     * @return array
     */
    public function export_results(access $access): array {
        $page = $access->get_page();
        $available = $this->can_view_results($page, $access->ismoderator);
        $results = $available
            ? $this->calculate_results($page, $access)
            : ['items' => [], 'responses' => 0, 'fullyCorrect' => null];
        $results['items'] = array_map(
            fn(array $item): array => [
                'id' => $this->export_item_id($access, $item['id']),
                'text' => self::format_text_plain($item['text'], $access->context),
                'textHtml' => format_string($item['text'], true, ['context' => $access->context]),
            ] + $item,
            $results['items']
        );
        return ['available' => $available, 'useCorrectOrder' => $this->uses_correct_order($page)] + $results;
    }

    #[\Override]
    public function export_results_csv(\stdClass $page, context_module $context, access $access): array {
        $results = $this->calculate_results($page, $access);
        $votes = $this->get_method($page) === self::METHOD_VOTES;
        $summary = [];
        foreach ($results['items'] as $place => $item) {
            $item['text'] = self::format_text_plain($item['text'], $context);
            $summary[] = $votes
                ? [$place + 1, $item['text'], $item['score'], $item['up'], $item['down']]
                : [$place + 1, $item['text'], $item['averagePosition'] ?? '', $item['correctPosition'] ?? ''];
        }

        // In separate groups the suggestions of other groups and the rankings of their members stay hidden.
        $items = $this->get_visible_items($page, $access);
        $responses = $this->restrict_responses(
            $page,
            $access->filter_visible($this->get_responses($page), fn(array $response): int => $response['userid']),
            $items
        );
        $anonymous = $this->is_anonymous($page);
        if ($anonymous) {
            $responses = $this->order_anonymously($page, $responses, fn(array $response): int => $response['userid']);
        }
        $names = $this->get_participant_names($page, array_column($responses, 'userid'));
        $timeformat = get_string('strftimedatetimeshortaccurate', 'core_langconfig');
        $texts = array_map(fn(\stdClass $item): string => self::format_text_plain((string) $item->text, $context), $items);
        $rankings = [];
        foreach ($responses as $response) {
            $describe = $votes
                ? fn(int $id): string => ($response['values'][$id] > 0 ? '+ ' : '- ') . $texts[$id]
                : fn(int $id): string => $texts[$id];
            $rankings[] = [
                $names[$response['userid']],
                implode($votes ? ', ' : ' > ', array_map($describe, $response['itemids'])),
                $anonymous ? '' : userdate($response['timecreated'], $timeformat),
            ];
        }

        return [
            [
                'columns' => $votes ? [
                    get_string('place', 'mootimetertool_ranking'),
                    get_string('item', 'mootimetertool_ranking'),
                    get_string('score', 'mootimetertool_ranking'),
                    get_string('upvotes', 'mootimetertool_ranking'),
                    get_string('downvotes', 'mootimetertool_ranking'),
                ] : [
                    get_string('place', 'mootimetertool_ranking'),
                    get_string('item', 'mootimetertool_ranking'),
                    get_string('averageposition', 'mootimetertool_ranking'),
                    get_string('correctposition', 'mootimetertool_ranking'),
                ],
                'rows' => $summary,
            ],
            [
                'columns' => [
                    get_string('csv_participant', 'mod_mootimeter'),
                    get_string($votes ? 'votes' : 'ranking', 'mootimetertool_ranking'),
                    get_string('csv_time', 'mod_mootimeter'),
                ],
                'rows' => $rankings,
            ],
        ];
    }
}
