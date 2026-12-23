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

use mod_mootimeter\helper;

/**
 * Progress of a participant in a mootimeter activity, the base of the custom completion rules.
 *
 * Only pages visible to participants and of tools with answers count. Anonymous pages do not count as correctly
 * answered, so the completion does not reveal how a participant answered them. Pages only count as correctly answered
 * once their submission is closed, otherwise changing the answer until the activity is complete would reveal the
 * correct answer.
 *
 * @package    mod_mootimeter
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class completion_calculator {
    /**
     * Calculate the progress of a user.
     *
     * @param int $instanceid
     * @param int $userid
     * @return array with the keys answered (number of answered pages), answeredall (whether all visible pages are
     *               answered, false without visible pages) and correct (number of correctly answered pages)
     */
    public function calculate(int $instanceid, int $userid): array {
        // Pages without answers, e.g. information slides, can not be answered and do not count.
        $pages = array_filter(
            (new helper())->get_pages($instanceid, true),
            fn(\stdClass $page): bool => helper::get_toolhelper($page->tool)->supports_answers()
        );
        // The checks below read several settings of every page.
        helper::preload_tool_configs(array_keys($pages));
        $anonymous = helper::get_tool_configs(array_keys($pages), 'anonymousmode');
        $helper = new helper();

        $bytool = [];
        foreach ($pages as $page) {
            $bytool[$page->tool][] = (int) $page->id;
        }

        $answered = 0;
        $correct = 0;
        foreach ($bytool as $tool => $pageids) {
            $toolhelper = helper::get_toolhelper($tool);
            $answered += count($toolhelper->get_answered_pageids($pageids, $userid));
            $final = fn(int $pageid): bool => empty($anonymous[$pageid]) && !$helper->is_submission_open($pages[$pageid]);
            $named = array_values(array_filter($pageids, $final));
            $correct += count($toolhelper->get_correct_pageids($named, $userid));
        }

        return [
            'answered' => $answered,
            'answeredall' => $pages && $answered === count($pages),
            'correct' => $correct,
        ];
    }
}
