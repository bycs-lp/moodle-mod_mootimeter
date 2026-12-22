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

namespace mootimetertool_qanda;

use core\context\module as context_module;
use core\param;
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\not_found_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\local\access;
use mod_mootimeter\route\api_util;

/**
 * Q&A walls: participants ask questions and vote for the questions of others, moderators answer and moderate them.
 *
 * The answer table holds the questions, the votes are stored with one record per participant and question. Asking and
 * voting both count as answering the page.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class qanda extends \mod_mootimeter\toolhelper {
    /** @var int Status of an open question. */
    const STATUS_OPEN = 0;
    /** @var int Status of an answered question. */
    const STATUS_ANSWERED = 1;

    /** @var int Default maximum length of a question. */
    const DEFAULT_MAX_LENGTH = 500;
    /** @var int Highest maximum length of a question. */
    const MAX_LENGTH = 1000;
    /** @var int Highest number of votes of a participant for one question. */
    const MAX_VOTES_PER_QUESTION = 10;

    /** @var string Order by votes. */
    const ORDER_TOP = 'top';
    /** @var string Order by time. */
    const ORDER_NEW = 'new';

    #[\Override]
    public function get_answer_column(): string {
        return 'text';
    }

    #[\Override]
    public function get_answer_table(): string {
        return 'mootimetertool_qanda_questions';
    }

    #[\Override]
    public function get_react_components(): array {
        return ['menu' => ''] + parent::get_react_components();
    }

    #[\Override]
    public function get_respondents_sql(array $pageids): array {
        global $DB;

        [$questionsql, $questionparams] = $DB->get_in_or_equal($pageids, SQL_PARAMS_NAMED, 'qpage');
        [$votesql, $voteparams] = $DB->get_in_or_equal($pageids, SQL_PARAMS_NAMED, 'vpage');
        $sql = "SELECT pageid, usermodified AS userid FROM {mootimetertool_qanda_questions} WHERE pageid $questionsql
                 UNION ALL
                SELECT pageid, usermodified AS userid FROM {mootimetertool_qanda_votes} WHERE pageid $votesql";
        return [$sql, $questionparams + $voteparams];
    }

    #[\Override]
    public function delete_answer_records(\stdClass $page, array $conditions): void {
        global $DB;

        if (!$conditions) {
            $DB->delete_records('mootimetertool_qanda_votes', ['pageid' => $page->id]);
            $DB->delete_records('mootimetertool_qanda_questions', ['pageid' => $page->id]);
            return;
        }

        $userid = (int) $conditions['usermodified'];
        $transaction = $DB->start_delegated_transaction();
        $voted = $DB->get_fieldset_select(
            'mootimetertool_qanda_votes',
            'questionid',
            'pageid = :pageid AND usermodified = :userid',
            ['pageid' => $page->id, 'userid' => $userid]
        );
        $DB->delete_records('mootimetertool_qanda_votes', ['pageid' => $page->id, 'usermodified' => $userid]);
        $questionids = $DB->get_fieldset_select(
            'mootimetertool_qanda_questions',
            'id',
            'pageid = :pageid AND usermodified = :userid',
            ['pageid' => $page->id, 'userid' => $userid]
        );
        $othervotes = false;
        if ($questionids) {
            [$insql, $params] = $DB->get_in_or_equal($questionids, SQL_PARAMS_NAMED);
            $othervotes = $DB->record_exists_select('mootimetertool_qanda_votes', "questionid $insql", $params);
            $DB->delete_records_select('mootimetertool_qanda_votes', "questionid $insql", $params);
            $DB->delete_records_select('mootimetertool_qanda_questions', "id $insql", $params);
        }
        $this->recount_votes(array_diff($voted, $questionids));
        $transaction->allow_commit();

        // Votes of others for the deleted questions may have completed their activity.
        if ($othervotes) {
            $this->queue_completion_recalculation((int) $page->instance);
        }
    }

    #[\Override]
    public function hook_after_new_page_created(\stdClass $page): void {
    }

    #[\Override]
    public function delete_page_tool(\stdClass $page): void {
        global $DB;
        $DB->delete_records('mootimetertool_qanda_votes', ['pageid' => $page->id]);
        $DB->delete_records('mootimetertool_qanda_questions', ['pageid' => $page->id]);
    }

    /**
     * Get the settings of a page.
     *
     * @param \stdClass $page
     * @return array with the keys votesPerUser (0 for unlimited), votesPerQuestion, questionsPerUser (0 for unlimited),
     *               maxLength and allowOwnVotes (whether participants may vote for their own questions)
     */
    public function get_settings(\stdClass $page): array {
        return [
            'votesPerUser' => max(0, (int) self::get_tool_config($page, 'votesperuser', '0')),
            'votesPerQuestion' => min(
                self::MAX_VOTES_PER_QUESTION,
                max(1, (int) self::get_tool_config($page, 'votesperquestion', '1'))
            ),
            'questionsPerUser' => max(0, (int) self::get_tool_config($page, 'questionsperuser', '0')),
            'maxLength' => min(self::MAX_LENGTH, max(1, (int) self::get_tool_config(
                $page,
                'maxlength',
                (string) self::DEFAULT_MAX_LENGTH
            ))),
            'allowOwnVotes' => !empty(self::get_tool_config($page, 'allowownvotes')),
        ];
    }

    /**
     * Change the settings of a page.
     *
     * @param \stdClass $page
     * @param array $settings with the optional keys of {@see self::get_settings()}
     */
    public function update_settings(\stdClass $page, array $settings): void {
        $limits = [
            'votesPerUser' => ['votesperuser', 0, PHP_INT_MAX],
            'votesPerQuestion' => ['votesperquestion', 1, self::MAX_VOTES_PER_QUESTION],
            'questionsPerUser' => ['questionsperuser', 0, PHP_INT_MAX],
            'maxLength' => ['maxlength', 1, self::MAX_LENGTH],
        ];
        foreach ($limits as $key => [$name, $min, $max]) {
            if (array_key_exists($key, $settings)) {
                $this->set_tool_config($page, $name, (string) min($max, max($min, (int) $settings[$key])));
            }
        }
        if (array_key_exists('allowOwnVotes', $settings)) {
            $this->set_tool_config($page, 'allowownvotes', $settings['allowOwnVotes'] ? '1' : '0');
        }
    }

    /**
     * Get the questions of a page, cached.
     *
     * @param \stdClass $page
     * @return \stdClass[] keyed by id
     */
    public function get_questions(\stdClass $page): array {
        return $this->get_answers('mootimetertool_qanda_questions', $page->id);
    }

    /**
     * Get the questions the current user may see: in separate groups only the ones of the own groups.
     *
     * @param access $access access to the page
     * @return \stdClass[] keyed by id
     */
    public function get_visible_questions(access $access): array {
        global $DB;

        $questions = $access->filter_visible(
            $this->get_questions($access->get_page()),
            fn(\stdClass $question): int => (int) $question->usermodified
        );
        $visible = $access->get_visible_userids();
        if ($visible === null || !$questions) {
            return $questions;
        }
        // The stored sums contain the votes of all groups, members of a group only count the votes of their groups.
        [$questionsql, $params] = $DB->get_in_or_equal(array_keys($questions), SQL_PARAMS_NAMED, 'q');
        [$usersql, $userparams] = $DB->get_in_or_equal($visible, SQL_PARAMS_NAMED, 'u');
        $votes = $DB->get_records_sql_menu(
            "SELECT questionid, SUM(weight)
               FROM {mootimetertool_qanda_votes}
              WHERE questionid $questionsql AND usermodified $usersql
           GROUP BY questionid",
            $params + $userparams
        );
        return array_map(
            fn(\stdClass $question): \stdClass => (object) (['votes' => (int) ($votes[$question->id] ?? 0)] + (array) $question),
            $questions
        );
    }

    /**
     * Get the id of a question as exported: anonymous pages use public ids, the ids would reveal the order of the
     * questions and, together with the own question, their authors.
     *
     * @param \stdClass $page
     * @param int $questionid
     * @return int
     */
    public function export_question_id(\stdClass $page, int $questionid): int {
        return $this->is_anonymous($page) ? $this->get_public_id($page, $questionid, 'qandaquestion') : $questionid;
    }

    /**
     * Get the id of a question from an exported id.
     *
     * @param \stdClass $page
     * @param int $id exported id
     * @param int[] $questionids ids of the questions of the page
     * @return int the question id, 0 if no question has the id
     */
    public function resolve_question_id(\stdClass $page, int $id, array $questionids): int {
        if ($this->is_anonymous($page)) {
            return $this->resolve_public_id($page, $id, $questionids, 'qandaquestion');
        }
        return in_array($id, array_map('intval', $questionids), true) ? $id : 0;
    }

    /**
     * Get a question of a page.
     *
     * @param \stdClass $page
     * @param int $questionid
     * @return \stdClass
     * @throws not_found_exception
     */
    public function get_question(\stdClass $page, int $questionid): \stdClass {
        return $this->get_questions($page)[$questionid]
            ?? throw new not_found_exception('questionnotfound', 'mootimetertool_qanda', $questionid);
    }

    /**
     * Get the votes of a participant on a page.
     *
     * @param \stdClass $page
     * @param int $userid
     * @return int[] weight by question id
     */
    public function get_user_votes(\stdClass $page, int $userid): array {
        global $DB;
        return array_map('intval', $DB->get_records_menu(
            'mootimetertool_qanda_votes',
            ['pageid' => $page->id, 'usermodified' => $userid],
            '',
            'questionid, weight'
        ));
    }

    /**
     * Validate the text of a question.
     *
     * @param \stdClass $page
     * @param string $text
     * @return string the cleaned text
     * @throws validation_exception
     */
    protected function validate_text(\stdClass $page, string $text): string {
        $text = trim(param::TEXT->clean($text));
        $maxlength = $this->get_settings($page)['maxLength'];
        $error = null;
        if ($text === '') {
            $error = 'emptyquestion';
        } else if (\core_text::strlen($text) > $maxlength) {
            $error = 'questiontoolong';
        }
        if ($error) {
            throw new validation_exception($error, 'mootimetertool_qanda', $maxlength, [
                ['field' => 'text', 'message' => get_string($error, 'mootimetertool_qanda', $maxlength)],
            ]);
        }
        return $text;
    }

    /**
     * Ask a question as the current user.
     *
     * @param \stdClass $page
     * @param string $text
     * @return \stdClass the new question
     * @throws conflict_exception|validation_exception
     */
    public function submit_question(\stdClass $page, string $text): \stdClass {
        // The checks run while holding the lock, so the moderator can not change the state in between.
        return self::with_lock(
            self::page_lock_key((int) $page->id),
            fn(): \stdClass => $this->submit_question_locked($page, $text),
        );
    }

    /**
     * See {@see self::submit_question()}, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param string $text
     * @return \stdClass the new question
     * @throws conflict_exception|validation_exception
     */
    protected function submit_question_locked(\stdClass $page, string $text): \stdClass {
        global $USER;

        $this->require_submission_open($page);
        $text = $this->validate_text($page, $text);
        $limit = $this->get_settings($page)['questionsPerUser'];

        // Parallel requests of the same user must not exceed the limit.
        $lock = self::page_lock_key((int) $page->id);
        $questionid = self::with_lock($lock, function () use ($USER, $page, $text, $limit): int {
            global $DB;
            $own = $DB->count_records('mootimetertool_qanda_questions', ['pageid' => $page->id, 'usermodified' => $USER->id]);
            if ($limit && $own >= $limit) {
                throw new conflict_exception('toomanyquestions', 'mootimetertool_qanda', $limit);
            }
            return $this->store_answer('mootimetertool_qanda_questions', [(object) [
                'pageid' => $page->id,
                'text' => $text,
                'status' => self::STATUS_OPEN,
                'hidden' => 0,
                'pinned' => 0,
                'votes' => 0,
            ]])[0];
        });
        return $this->get_question($page, (int) $questionid);
    }

    /**
     * Set the number of votes of the current user for a question.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     * @param int $weight 0 to withdraw the votes
     * @param bool $ismoderator moderators may always vote for their own questions
     * @return \stdClass the question with the new number of votes
     * @throws conflict_exception|validation_exception
     */
    public function vote(\stdClass $page, \stdClass $question, int $weight, bool $ismoderator = false): \stdClass {
        // The checks run while holding the lock, so the moderator can not change the state in between.
        return self::with_lock(
            self::page_lock_key((int) $page->id),
            fn(): \stdClass => $this->vote_locked($page, $question, $weight, $ismoderator),
        );
    }

    /**
     * See {@see self::vote()}, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     * @param int $weight 0 to withdraw the votes
     * @param bool $ismoderator moderators may always vote for their own questions
     * @return \stdClass the question with the new number of votes
     * @throws conflict_exception|validation_exception
     */
    protected function vote_locked(\stdClass $page, \stdClass $question, int $weight, bool $ismoderator = false): \stdClass {
        global $DB, $USER;

        // The question may have been changed or deleted while the request waited for the lock.
        $question = $this->get_question($page, (int) $question->id);
        $this->require_submission_open($page);
        $settings = $this->get_settings($page);
        if ($weight < 0 || $weight > $settings['votesPerQuestion']) {
            throw new validation_exception('invalidweight', 'mootimetertool_qanda', $settings['votesPerQuestion'], [
                [
                    'field' => 'weight',
                    'message' => get_string('invalidweight', 'mootimetertool_qanda', $settings['votesPerQuestion']),
                ],
            ]);
        }
        if (!$ismoderator && !$settings['allowOwnVotes'] && (int) $question->usermodified === (int) $USER->id) {
            throw new conflict_exception('ownquestion', 'mootimetertool_qanda');
        }
        if (!empty($question->hidden) || (int) $question->status !== self::STATUS_OPEN) {
            throw new conflict_exception('questionclosed', 'mootimetertool_qanda');
        }

        // Parallel votes of the same user must neither exceed the budget nor insert the vote twice.
        $lock = self::page_lock_key((int) $page->id);
        self::with_lock($lock, fn() => $this->store_vote($page, $question, $weight, $settings['votesPerUser']));

        $this->clear_caches((int) $page->id);
        $this->update_completion((int) $page->instance, (int) $USER->id);
        return $this->get_question($page, (int) $question->id);
    }

    /**
     * Store the votes of the current user for a question, the caller holds the answer lock of the user.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     * @param int $weight
     * @param int $budget votes per user, 0 for unlimited
     * @throws conflict_exception if the user has no votes left
     */
    protected function store_vote(\stdClass $page, \stdClass $question, int $weight, int $budget): void {
        global $DB, $USER;

        $votes = $this->get_user_votes($page, (int) $USER->id);
        $current = $votes[$question->id] ?? 0;
        $others = array_sum($votes) - $current;
        // Reducing the votes is always possible, also if the budget has been lowered meanwhile.
        if ($budget && $weight > $current && $others + $weight > $budget) {
            throw new conflict_exception('novotesleft', 'mootimetertool_qanda');
        }

        $transaction = $DB->start_delegated_transaction();
        $conditions = ['questionid' => $question->id, 'usermodified' => $USER->id];
        $record = $DB->get_record('mootimetertool_qanda_votes', $conditions);
        if ($weight === 0) {
            $DB->delete_records('mootimetertool_qanda_votes', $conditions);
        } else if ($record) {
            $DB->update_record('mootimetertool_qanda_votes', (object) [
                'id' => $record->id,
                'weight' => $weight,
                'timemodified' => self::now(),
            ]);
        } else {
            $DB->insert_record('mootimetertool_qanda_votes', (object) ($conditions + [
                'pageid' => $page->id,
                'weight' => $weight,
                'timecreated' => self::now(),
                'timemodified' => 0,
            ]));
        }
        $this->recount_votes([(int) $question->id]);
        $transaction->allow_commit();
    }

    /**
     * Recalculate the number of votes of questions from the votes.
     *
     * The sum is calculated instead of incremented, so concurrent votes for the same question are not lost.
     *
     * @param int[] $questionids
     */
    protected function recount_votes(array $questionids): void {
        global $DB;

        foreach ($questionids as $questionid) {
            $sum = (int) $DB->get_field_sql(
                "SELECT COALESCE(SUM(weight), 0) FROM {mootimetertool_qanda_votes} WHERE questionid = :questionid",
                ['questionid' => $questionid]
            );
            $DB->set_field('mootimetertool_qanda_questions', 'votes', $sum, ['id' => $questionid]);
        }
    }

    /**
     * Change a question. Changing the text is the only change of authors, the other changes need a moderator.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     * @param array $changes with the optional keys text, answered, hidden and pinned
     * @return \stdClass the changed question
     * @throws validation_exception
     */
    public function update_question(\stdClass $page, \stdClass $question, array $changes): \stdClass {
        // The checks run while holding the lock, so the moderator can not change the state in between.
        return self::with_lock(
            self::page_lock_key((int) $page->id),
            fn(): \stdClass => $this->update_question_locked($page, $question, $changes),
        );
    }

    /**
     * See {@see self::update_question()}, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     * @param array $changes with the optional keys text, answered, hidden and pinned
     * @return \stdClass the changed question
     * @throws validation_exception
     */
    protected function update_question_locked(\stdClass $page, \stdClass $question, array $changes): \stdClass {
        global $DB;

        $record = (object) ['id' => $question->id, 'timemodified' => self::now()];
        if (array_key_exists('text', $changes)) {
            $record->text = $this->validate_text($page, (string) $changes['text']);
        }
        if (array_key_exists('answered', $changes)) {
            $record->status = $changes['answered'] ? self::STATUS_ANSWERED : self::STATUS_OPEN;
        }
        foreach (['hidden', 'pinned'] as $flag) {
            if (array_key_exists($flag, $changes)) {
                $record->$flag = $changes[$flag] ? 1 : 0;
            }
        }
        $DB->update_record('mootimetertool_qanda_questions', $record);

        $this->clear_caches((int) $page->id);
        $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
        return $this->get_question($page, (int) $question->id);
    }

    /**
     * Delete a question with its votes.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     */
    public function delete_question(\stdClass $page, \stdClass $question): void {
        // The checks run while holding the lock, so the moderator can not change the state in between.
        self::with_lock(
            self::page_lock_key((int) $page->id),
            function () use ($page, $question): void {
                $this->delete_question_locked($page, $question);
            },
        );
    }

    /**
     * See {@see self::delete_question()}, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param \stdClass $question
     */
    protected function delete_question_locked(\stdClass $page, \stdClass $question): void {
        global $DB;

        $transaction = $DB->start_delegated_transaction();
        $DB->delete_records('mootimetertool_qanda_votes', ['questionid' => $question->id]);
        $DB->delete_records('mootimetertool_qanda_questions', ['id' => $question->id]);
        $transaction->allow_commit();

        $this->clear_caches((int) $page->id);
        $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
        // The author and the voters may lose their answer of the page.
        $this->queue_completion_recalculation((int) $page->instance);
    }

    /**
     * Sort questions: pinned questions first, answered ones last, then by votes or by time.
     *
     * In the anonymous mode the order by time is not available, it could reveal when a participant asked. Questions with
     * the same number of votes are ordered pseudo-randomly then.
     *
     * @param \stdClass $page
     * @param \stdClass[] $questions
     * @param string $order one of the ORDER_ constants
     * @return \stdClass[]
     */
    public function sort_questions(\stdClass $page, array $questions, string $order): array {
        $anonymous = $this->is_anonymous($page);
        if ($anonymous) {
            $questions = $this->order_anonymously($page, $questions, fn(\stdClass $question): int => (int) $question->id);
            $order = self::ORDER_TOP;
        } else {
            usort($questions, fn(\stdClass $a, \stdClass $b): int => $b->id <=> $a->id);
        }
        $open = fn(\stdClass $question): int => (int) ((int) $question->status === self::STATUS_OPEN);
        $rank = $order === self::ORDER_TOP
            ? fn(\stdClass $question): array => [(int) $question->pinned, $open($question), (int) $question->votes]
            : fn(\stdClass $question): array => [(int) $question->pinned, $open($question)];
        // The sort is stable, ties keep the order of the time or the anonymous order.
        usort($questions, fn(\stdClass $a, \stdClass $b): int => $rank($b) <=> $rank($a));
        return $questions;
    }

    /**
     * Export questions, loading the names of the authors at once.
     *
     * @param access $access access to the page
     * @param \stdClass[] $questions
     * @return array[]
     */
    public function export_questions(access $access, array $questions): array {
        global $USER;

        $page = $access->get_page();
        $votes = $this->get_user_votes($page, (int) $USER->id);
        $names = $this->get_participant_names($page, array_map(fn(\stdClass $q): int => (int) $q->usermodified, $questions));
        // The time of anonymous questions could be matched with the completion times of the participants.
        $anonymous = $this->is_anonymous($page);
        return array_map(fn(\stdClass $question): array => [
            'id' => $this->export_question_id($page, (int) $question->id),
            'text' => (string) $question->text,
            'votes' => (int) $question->votes,
            'myWeight' => $votes[$question->id] ?? 0,
            'isOwn' => (int) $question->usermodified === (int) $USER->id,
            'answered' => (int) $question->status === self::STATUS_ANSWERED,
            'hidden' => !empty($question->hidden),
            'pinned' => !empty($question->pinned),
            'fullName' => $names[(int) $question->usermodified],
            'createdAt' => $anonymous ? null : api_util::format_datetime((int) $question->timecreated),
            'createdAtText' => $anonymous ? null : api_util::format_userdate((int) $question->timecreated),
        ], array_values($questions));
    }

    /**
     * Export the settings and the remaining votes and questions of the current user.
     *
     * @param access $access access to the page
     * @return array
     */
    public function export_page_data(access $access): array {
        global $USER;

        $page = $access->get_page();
        $settings = $this->get_settings($page);
        $used = array_sum($this->get_user_votes($page, (int) $USER->id));
        $asked = count(array_filter(
            $this->get_questions($page),
            fn(\stdClass $question): bool => (int) $question->usermodified === (int) $USER->id
        ));
        return [
            'pageId' => (int) $page->id,
            'votesLeft' => $settings['votesPerUser'] ? max(0, $settings['votesPerUser'] - $used) : null,
            'questionsLeft' => $settings['questionsPerUser'] ? max(0, $settings['questionsPerUser'] - $asked) : null,
        ] + $settings;
    }

    /**
     * Export the most voted visible questions for the projection, if the current user may see the results.
     *
     * Answered questions follow the open ones, so the projection shows what has been discussed.
     *
     * @param access $access access to the page
     * @param int $limit maximum number of questions
     * @return array
     */
    public function export_results(access $access, int $limit = 10): array {
        $page = $access->get_page();
        $available = $this->can_view_results($page, $access->ismoderator);
        $questions = [];
        if ($available) {
            $visible = array_filter(
                $this->get_visible_questions($access),
                fn(\stdClass $question): bool => empty($question->hidden)
            );
            $sorted = $this->sort_questions($page, $visible, self::ORDER_TOP);
            $questions = $this->export_questions($access, array_slice($sorted, 0, $limit));
        }
        return ['available' => $available, 'questions' => $questions];
    }

    #[\Override]
    public function export_results_csv(\stdClass $page, context_module $context, access $access): array {
        $questions = $this->sort_questions($page, $this->get_visible_questions($access), self::ORDER_TOP);
        $names = $this->get_participant_names($page, array_map(fn(\stdClass $q): int => (int) $q->usermodified, $questions));
        $anonymous = $this->is_anonymous($page);
        $timeformat = get_string('strftimedatetimeshortaccurate', 'core_langconfig');
        $rows = [];
        foreach ($questions as $question) {
            $status = [];
            if ((int) $question->status === self::STATUS_ANSWERED) {
                $status[] = get_string('answered', 'mootimetertool_qanda');
            }
            if (!empty($question->hidden)) {
                $status[] = get_string('hidden', 'mootimetertool_qanda');
            }
            $rows[] = [
                $names[(int) $question->usermodified],
                (string) $question->text,
                (int) $question->votes,
                implode(', ', $status),
                $anonymous ? '' : userdate((int) $question->timecreated, $timeformat),
            ];
        }
        return [[
            'columns' => [
                get_string('csv_participant', 'mod_mootimeter'),
                get_string('question', 'mootimetertool_qanda'),
                get_string('votes', 'mootimetertool_qanda'),
                get_string('status'),
                get_string('csv_time', 'mod_mootimeter'),
            ],
            'rows' => $rows,
        ]];
    }
}
