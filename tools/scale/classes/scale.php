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

namespace mootimetertool_scale;

use core\context\module as context_module;
use core\param;
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\not_found_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\local\access;
use mod_mootimeter\route\api_util;

/**
 * Scale pages: participants rate one or more statements on an integer scale, e.g. a Likert scale.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class scale extends \mod_mootimeter\toolhelper {
    /** @var int Lowest allowed minimum of the scale. */
    const SCALE_LOWEST = -100;
    /** @var int Highest allowed maximum of the scale. */
    const SCALE_HIGHEST = 100;
    /** @var int Default minimum. */
    const DEFAULT_MIN = 1;
    /** @var int Default maximum. */
    const DEFAULT_MAX = 5;
    /** @var int Maximum number of statements of a page. */
    const MAX_STATEMENTS = 20;
    /** @var int Maximum length of a statement and a label. */
    const MAX_TEXT_LENGTH = 255;

    #[\Override]
    public function get_answer_column(): string {
        return 'value';
    }

    #[\Override]
    public function get_answer_table(): string {
        return 'mootimetertool_scale_answers';
    }

    #[\Override]
    public function hook_after_new_page_created(\stdClass $page): void {
        // A page with a single statement without text rates the question itself.
        $this->replace_statements($page, [['text' => '']]);
    }

    #[\Override]
    public function delete_page_tool(\stdClass $page): void {
        global $DB;
        $DB->delete_records('mootimetertool_scale_answers', ['pageid' => $page->id]);
        $DB->delete_records('mootimetertool_scale_statements', ['pageid' => $page->id]);
    }

    /**
     * Get the range of the scale of a page.
     *
     * @param \stdClass $page
     * @return int[] minimum and maximum
     */
    public function get_range(\stdClass $page): array {
        return [
            (int) self::get_tool_config($page, 'scalemin', (string) self::DEFAULT_MIN),
            (int) self::get_tool_config($page, 'scalemax', (string) self::DEFAULT_MAX),
        ];
    }

    /**
     * Whether participants must rate all statements of a page.
     *
     * @param \stdClass $page
     * @return bool
     */
    public function requires_all(\stdClass $page): bool {
        return !empty(self::get_tool_config($page, 'requireall'));
    }

    /**
     * Get the statements of a page.
     *
     * @param \stdClass $page
     * @return \stdClass[] keyed by id, ordered by the sort order
     */
    public function get_statements(\stdClass $page): array {
        global $DB;
        return $DB->get_records('mootimetertool_scale_statements', ['pageid' => $page->id], 'sortorder ASC, id ASC');
    }

    /**
     * Clean a statement or label.
     *
     * @param mixed $text
     * @param string $field name of the field for the validation error
     * @return string
     * @throws validation_exception if the text is too long
     */
    protected function clean_text(mixed $text, string $field): string {
        $text = trim(param::TEXT->clean((string) $text));
        if (\core_text::strlen($text) > self::MAX_TEXT_LENGTH) {
            throw new validation_exception('maximumchars', 'core', self::MAX_TEXT_LENGTH, [
                ['field' => $field, 'message' => get_string('maximumchars', 'core', self::MAX_TEXT_LENGTH)],
            ]);
        }
        return $text;
    }

    /**
     * Change the settings of a page.
     *
     * @param \stdClass $page
     * @param array $settings with the optional keys min, max, labelMin, labelMid, labelMax and requireAll
     * @throws conflict_exception if the range changes while ratings exist
     * @throws validation_exception if the range is invalid
     */
    public function update_settings(\stdClass $page, array $settings): void {
        [$min, $max] = $this->get_range($page);
        $newmin = array_key_exists('min', $settings) ? (int) $settings['min'] : $min;
        $newmax = array_key_exists('max', $settings) ? (int) $settings['max'] : $max;
        if ($newmin !== $min || $newmax !== $max) {
            // Stored ratings would be outside the new range or change their meaning.
            if ($this->has_answers($page)) {
                throw new conflict_exception('scalelocked', 'mootimetertool_scale');
            }
            if ($newmin < self::SCALE_LOWEST || $newmax > self::SCALE_HIGHEST || $newmin >= $newmax) {
                throw new validation_exception('scaleinvalid', 'mootimetertool_scale', null, [
                    ['field' => 'min', 'message' => get_string('scaleinvalid', 'mootimetertool_scale')],
                ]);
            }
            $this->set_tool_config($page, 'scalemin', (string) $newmin);
            $this->set_tool_config($page, 'scalemax', (string) $newmax);
        }

        foreach (['labelMin' => 'labelmin', 'labelMid' => 'labelmid', 'labelMax' => 'labelmax'] as $key => $name) {
            if (array_key_exists($key, $settings)) {
                $this->set_tool_config($page, $name, $this->clean_text($settings[$key], $key));
            }
        }
        if (array_key_exists('requireAll', $settings)) {
            $this->set_tool_config($page, 'requireall', $settings['requireAll'] ? '1' : '0');
        }
    }

    /**
     * Replace the statements of a page. Ratings of removed statements are deleted.
     *
     * @param \stdClass $page
     * @param array[] $items in the new order, with the key text and the key id for existing statements
     * @throws validation_exception
     */
    public function replace_statements(\stdClass $page, array $items): void {
        global $DB;

        $existing = $this->get_statements($page);
        if (!$items || count($items) > self::MAX_STATEMENTS) {
            $identifier = $items ? 'toomanystatements' : 'atleastonestatement';
            throw new validation_exception($identifier, 'mootimetertool_scale', self::MAX_STATEMENTS, [
                ['field' => 'items', 'message' => get_string($identifier, 'mootimetertool_scale', self::MAX_STATEMENTS)],
            ]);
        }
        $records = [];
        foreach (array_values($items) as $index => $item) {
            $id = (int) ($item['id'] ?? 0);
            if ($id && !isset($existing[$id])) {
                throw new validation_exception('unknownstatement', 'mootimetertool_scale', null, [
                    ['field' => "items[$index].id", 'message' => get_string('unknownstatement', 'mootimetertool_scale')],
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

        $removed = array_diff(array_keys($existing), array_column($records, 'id'));
        $transaction = $DB->start_delegated_transaction();
        foreach ($records as $record) {
            if ($record->id) {
                $DB->update_record('mootimetertool_scale_statements', $record);
            } else {
                unset($record->id);
                $record->timecreated = self::now();
                $DB->insert_record('mootimetertool_scale_statements', $record);
            }
        }
        if ($removed) {
            [$insql, $params] = $DB->get_in_or_equal($removed, SQL_PARAMS_NAMED);
            $DB->delete_records_select('mootimetertool_scale_answers', "statementid $insql", $params);
            $DB->delete_records_select('mootimetertool_scale_statements', "id $insql", $params);
        }
        $transaction->allow_commit();

        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
        if ($removed) {
            $this->clear_caches((int) $page->id);
            $this->notify_data_changed((int) $page->id, self::CHANGE_ANSWERS);
            $this->queue_completion_recalculation((int) $page->instance);
        }
    }

    /**
     * Store the ratings of the current user, replacing the previous ones.
     *
     * @param \stdClass $page
     * @param array[] $values list of ratings with the keys statementId and value
     * @return array the stored response, see {@see self::get_responses()}
     * @throws conflict_exception if the submission is closed
     * @throws validation_exception
     */
    public function submit_response(\stdClass $page, array $values): array {
        // Statements or options deleted at the same time must not invalidate the checked submission.
        return self::with_lock(
            self::page_lock_key((int) $page->id),
            fn(): array => $this->submit_response_locked($page, $values),
        );
    }

    /**
     * Validate and store a submission, the caller holds the lock of the page.
     *
     * @param \stdClass $page
     * @param array $values
     * @return array the stored response
     */
    protected function submit_response_locked(\stdClass $page, array $values): array {
        global $USER;

        $this->require_submission_open($page);

        [$min, $max] = $this->get_range($page);
        $statements = $this->get_statements($page);
        $ratings = [];
        foreach (array_values($values) as $index => $rating) {
            $statementid = (int) ($rating['statementId'] ?? 0);
            if (!isset($statements[$statementid])) {
                throw new validation_exception('unknownstatement', 'mootimetertool_scale', null, [
                    ['field' => "values[$index].statementId", 'message' => get_string('unknownstatement', 'mootimetertool_scale')],
                ]);
            }
            $value = $rating['value'] ?? null;
            if (!is_int($value) || $value < $min || $value > $max) {
                $a = (object) ['min' => $min, 'max' => $max];
                throw new validation_exception('outofrange', 'mootimetertool_scale', $a, [
                    ['field' => "values[$index].value", 'message' => get_string('outofrange', 'mootimetertool_scale', $a)],
                ]);
            }
            $ratings[$statementid] = $value;
        }
        $required = $this->requires_all($page) ? count($statements) : 1;
        if (count($ratings) < $required) {
            $identifier = $this->requires_all($page) ? 'allstatementsrequired' : 'atleastonerating';
            throw new validation_exception($identifier, 'mootimetertool_scale', null, [
                ['field' => 'values', 'message' => get_string($identifier, 'mootimetertool_scale')],
            ]);
        }

        $records = [];
        foreach ($ratings as $statementid => $value) {
            $records[] = (object) ['pageid' => $page->id, 'statementid' => $statementid, 'value' => $value];
        }
        $this->store_answer('mootimetertool_scale_answers', $records, true);
        return $this->get_responses($page)[(int) $USER->id];
    }

    /**
     * Get the ratings of a page grouped by participant.
     *
     * @param \stdClass $page
     * @return array[] keyed by user id, with the keys id (of the first rating, it identifies the response without revealing
     *                 the participant), userid, timecreated and values (value by statement id)
     */
    public function get_responses(\stdClass $page): array {
        $responses = [];
        $statements = $this->get_statements($page);
        foreach ($this->get_answers('mootimetertool_scale_answers', $page->id) as $answer) {
            if (!isset($statements[$answer->statementid])) {
                // The statement has been deleted while the rating was submitted.
                continue;
            }
            $userid = (int) $answer->usermodified;
            $responses[$userid] ??= [
                'id' => (int) $answer->id,
                'userid' => $userid,
                'timecreated' => (int) $answer->timecreated,
                'values' => [],
            ];
            $responses[$userid]['values'][(int) $answer->statementid] = (int) $answer->value;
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
        throw new not_found_exception('responsenotfound', 'mootimetertool_scale', $responseid);
    }

    /**
     * Delete the ratings of a response.
     *
     * @param \stdClass $page
     * @param array $response see {@see self::get_responses()}
     */
    public function delete_response(\stdClass $page, array $response): void {
        $this->delete_answers($page, ['usermodified' => $response['userid']]);
    }

    /**
     * Export responses, loading the names of the participants at once.
     *
     * @param \stdClass $page
     * @param array[] $responses see {@see self::get_responses()}
     * @return array[]
     */
    public function export_responses(\stdClass $page, array $responses): array {
        $names = $this->get_participant_names($page, array_column($responses, 'userid'));
        // The time of anonymous ratings could be matched with the completion times of the participants.
        $anonymous = $this->is_anonymous($page);
        return array_map(fn(array $response): array => [
            'id' => $this->export_response_id($page, $response['id']),
            'fullName' => $names[$response['userid']],
            'values' => array_map(
                fn(int $statementid, int $value): array => ['statementId' => $statementid, 'value' => $value],
                array_keys($response['values']),
                array_values($response['values'])
            ),
            'createdAt' => $anonymous ? null : api_util::format_datetime($response['timecreated']),
            'createdAtText' => $anonymous ? null : api_util::format_userdate($response['timecreated']),
        ], array_values($responses));
    }

    /**
     * Export a statement.
     *
     * @param \stdClass $statement
     * @param access $access
     * @return array
     */
    protected function export_statement(\stdClass $statement, access $access): array {
        return [
            'id' => (int) $statement->id,
            'text' => $access->ismoderator ? (string) $statement->text : '',
            'textHtml' => format_string((string) $statement->text, true, ['context' => $access->context]),
        ];
    }

    /**
     * Export the settings, the statements and the own ratings.
     *
     * @param access $access access to the page
     * @return array
     */
    public function export_page_data(access $access): array {
        global $USER;

        $page = $access->get_page();
        [$min, $max] = $this->get_range($page);
        $own = $this->get_responses($page)[(int) $USER->id]['values'] ?? [];
        $format = fn(string $name): string => format_string(self::get_tool_config($page, $name), true, [
            'context' => $access->context,
        ]);

        return [
            'pageId' => (int) $page->id,
            'min' => $min,
            'max' => $max,
            'labelMin' => self::get_tool_config($page, 'labelmin'),
            'labelMid' => self::get_tool_config($page, 'labelmid'),
            'labelMax' => self::get_tool_config($page, 'labelmax'),
            'labelMinHtml' => $format('labelmin'),
            'labelMidHtml' => $format('labelmid'),
            'labelMaxHtml' => $format('labelmax'),
            'requireAll' => $this->requires_all($page),
            'statements' => array_values(array_map(
                fn(\stdClass $statement): array => $this->export_statement($statement, $access),
                $this->get_statements($page)
            )),
            'ownValues' => array_map(
                fn(int $statementid, int $value): array => ['statementId' => $statementid, 'value' => $value],
                array_keys($own),
                array_values($own)
            ),
        ];
    }

    /**
     * Calculate the distribution, mean and median of ratings.
     *
     * @param int[] $values
     * @param int $min
     * @param int $max
     * @return array with the keys counts (count per scale value from min to max), count, mean and median (null without
     *               ratings)
     */
    public static function calculate_statistics(array $values, int $min, int $max): array {
        $counts = array_fill_keys(range($min, $max), 0);
        foreach ($values as $value) {
            $counts[$value]++;
        }
        $count = count($values);
        $mean = null;
        $median = null;
        if ($count) {
            sort($values);
            $middle = intdiv($count, 2);
            $mean = round(array_sum($values) / $count, 2);
            $median = $count % 2 ? (float) $values[$middle] : ($values[$middle - 1] + $values[$middle]) / 2.0;
        }
        return ['counts' => array_values($counts), 'count' => $count, 'mean' => $mean, 'median' => $median];
    }

    /**
     * Get the statistics of all statements of a page.
     *
     * @param \stdClass $page
     * @param access|null $access counts only the ratings the user may see, null for all ratings, e.g. for the CSV export
     * @return array[] keyed by statement id, see {@see self::calculate_statistics()}
     */
    protected function get_statistics(\stdClass $page, ?access $access = null): array {
        [$min, $max] = $this->get_range($page);
        $values = array_fill_keys(array_keys($this->get_statements($page)), []);
        $answers = $this->get_answers('mootimetertool_scale_answers', $page->id);
        if ($access) {
            $answers = $access->filter_visible($answers, fn(\stdClass $answer): int => (int) $answer->usermodified);
        }
        foreach ($answers as $answer) {
            if (isset($values[(int) $answer->statementid])) {
                $values[(int) $answer->statementid][] = (int) $answer->value;
            }
        }
        return array_map(fn(array $ratings): array => self::calculate_statistics($ratings, $min, $max), $values);
    }

    /**
     * Export the statistics of the statements, if the current user may see the results.
     *
     * @param access $access access to the page
     * @return array
     */
    public function export_results(access $access): array {
        $page = $access->get_page();
        $available = $this->can_view_results($page, $access->ismoderator);
        $statements = [];
        if ($available) {
            $statistics = $this->get_statistics($page, $access);
            foreach ($this->get_statements($page) as $statement) {
                $statements[] = ['id' => (int) $statement->id, 'label' => format_string((string) $statement->text, true, [
                    'context' => $access->context,
                    'escape' => false,
                ])] + $statistics[$statement->id];
            }
        }
        [$min, $max] = $this->get_range($page);
        return ['available' => $available, 'min' => $min, 'max' => $max, 'statements' => $statements];
    }

    #[\Override]
    public function export_results_csv(\stdClass $page, context_module $context, access $access): array {
        [$min, $max] = $this->get_range($page);
        $statistics = $this->get_statistics($page, $access);
        $texts = [];
        $summary = [];
        foreach ($this->get_statements($page) as $statement) {
            $text = format_string((string) $statement->text, true, ['context' => $context, 'escape' => false]);
            $texts[(int) $statement->id] = $text;
            $row = $statistics[$statement->id];
            $summary[] = array_merge([$text, $row['count'], $row['mean'] ?? '', $row['median'] ?? ''], $row['counts']);
        }

        $responses = $access->filter_visible($this->get_responses($page), fn(array $response): int => $response['userid']);
        $anonymous = $this->is_anonymous($page);
        if ($anonymous) {
            $responses = $this->order_anonymously($page, $responses, fn(array $response): int => $response['userid']);
        }
        $names = $this->get_participant_names($page, array_column($responses, 'userid'));
        $timeformat = get_string('strftimedatetimeshortaccurate', 'core_langconfig');
        $ratings = [];
        foreach ($responses as $response) {
            foreach ($response['values'] as $statementid => $value) {
                $ratings[] = [
                    $names[$response['userid']],
                    $texts[$statementid],
                    $value,
                    $anonymous ? '' : userdate($response['timecreated'], $timeformat),
                ];
            }
        }

        return [
            [
                'columns' => array_merge([
                    get_string('csv_statement', 'mootimetertool_scale'),
                    get_string('csv_count', 'mod_mootimeter'),
                    get_string('csv_mean', 'mootimetertool_scale'),
                    get_string('csv_median', 'mootimetertool_scale'),
                ], array_map('strval', range($min, $max))),
                'rows' => $summary,
            ],
            [
                'columns' => [
                    get_string('csv_participant', 'mod_mootimeter'),
                    get_string('csv_statement', 'mootimetertool_scale'),
                    get_string('rating', 'mootimetertool_scale'),
                    get_string('csv_time', 'mod_mootimeter'),
                ],
                'rows' => $ratings,
            ],
        ];
    }
}
