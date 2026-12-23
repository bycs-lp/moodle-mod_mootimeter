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

namespace mod_mootimeter\local;

use core\param;
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\helper;

/**
 * Changes the common properties of a page as a whole: either all changes are stored or none.
 *
 * @package    mod_mootimeter
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class page_updater {
    /**
     * Constructor.
     *
     * @param helper $helper
     */
    public function __construct(
        /** @var helper The helper storing the pages and their settings. */
        private readonly helper $helper,
    ) {
    }

    /**
     * Change the properties of a page.
     *
     * All values are validated before anything is stored, the changes are stored in one transaction.
     *
     * @param \stdClass $page
     * @param array $changes with the optional keys of the PATCH request of a page
     * @throws validation_exception|conflict_exception
     */
    public function update(\stdClass $page, array $changes): void {
        $this->validate($page, $changes);

        $this->helper->transaction(function () use ($page, $changes): void {
            $helper = $this->helper;
            $flags = [
                'anonymousMode' => 'anonymousmode',
                'resultsPublished' => 'showonteacherpermission',
                'autoPublishResults' => 'autopublishresults',
                'participationVisible' => 'participationvisible',
            ];
            foreach ($flags as $key => $name) {
                if (array_key_exists($key, $changes)) {
                    $helper->set_tool_config($page, $name, $changes[$key] ? '1' : '0');
                }
            }
            if (array_key_exists('question', $changes)) {
                $helper->set_tool_config($page, 'question', self::clean_question($changes['question']));
            }
            if (array_key_exists('visible', $changes)) {
                $helper->set_page_visibility($page, (bool) $changes['visible']);
            }
            if (array_key_exists('position', $changes)) {
                $helper->move_page($page, (int) $changes['position']);
            }
            if (array_key_exists('submissionOpen', $changes)) {
                $helper->set_submission_open($page, (bool) $changes['submissionOpen']);
            }
            if (array_key_exists('countdownSeconds', $changes)) {
                $seconds = (int) $changes['countdownSeconds'];
                if ($seconds === 0) {
                    $helper->cancel_countdown($page);
                } else {
                    $helper->start_countdown($page, $seconds);
                }
            }
            if (array_key_exists('countdownDefaultSeconds', $changes)) {
                $helper->set_default_countdown($page, (int) $changes['countdownDefaultSeconds']);
            }
            if (array_key_exists('countdownExtendSeconds', $changes)) {
                $helper->extend_countdown($page, (int) $changes['countdownExtendSeconds']);
            }
        });
    }

    /**
     * Validate the changes before anything is stored.
     *
     * @param \stdClass $page
     * @param array $changes
     * @throws validation_exception|conflict_exception
     */
    protected function validate(\stdClass $page, array $changes): void {
        $errors = [];
        foreach (['countdownSeconds', 'countdownDefaultSeconds', 'countdownExtendSeconds'] as $field) {
            if (!array_key_exists($field, $changes)) {
                continue;
            }
            $seconds = (int) $changes[$field];
            // Zero stops the countdown or removes the default countdown, extending by zero makes no sense.
            $optional = $field !== 'countdownExtendSeconds';
            if (($seconds !== 0 || !$optional) && ($seconds < helper::COUNTDOWN_MIN || $seconds > helper::COUNTDOWN_MAX)) {
                $errors[] = $field;
            }
        }
        if ($errors) {
            $range = (object) ['min' => helper::COUNTDOWN_MIN, 'max' => helper::COUNTDOWN_MAX];
            $message = get_string('invalidcountdown', 'mod_mootimeter', $range);
            throw new validation_exception('invalidcountdown', 'mod_mootimeter', $range, array_map(
                fn(string $field): array => ['field' => $field, 'message' => $message],
                $errors,
            ));
        }

        $maxlength = helper::QUESTION_MAX_LENGTH;
        if (\core_text::strlen(self::clean_question($changes['question'] ?? '')) > $maxlength) {
            throw new validation_exception('maximumchars', 'core', $maxlength, [
                ['field' => 'question', 'message' => get_string('maximumchars', 'core', $maxlength)],
            ]);
        }

        if (array_key_exists('anonymousMode', $changes)) {
            $anonymous = (bool) $changes['anonymousMode'];
            if ($anonymous !== !empty(helper::get_tool_config($page, 'anonymousmode')) && $this->helper->has_answers($page)) {
                throw new conflict_exception('anonymousmodelocked', 'mod_mootimeter');
            }
        }
        $startscountdown = !empty($changes['countdownSeconds']);
        if (array_key_exists('countdownExtendSeconds', $changes) && !$startscountdown && !$this->helper->get_countdown_end($page)) {
            throw new conflict_exception('nocountdown', 'mod_mootimeter');
        }
    }

    /**
     * Clean a question.
     *
     * @param mixed $question
     * @return string
     */
    private static function clean_question(mixed $question): string {
        return trim(param::TEXT->clean((string) $question));
    }
}
