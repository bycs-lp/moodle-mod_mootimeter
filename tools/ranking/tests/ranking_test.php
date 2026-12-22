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

use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\helper;
use mod_mootimeter\local\access;
use mod_mootimeter\local\completion_calculator;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Tests for the statements, phases and rankings of ranking pages.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(ranking::class)]
final class ranking_test extends \advanced_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var \stdClass The mootimeter module record. */
    private \stdClass $module;

    /** @var \stdClass The ranking page. */
    private \stdClass $page;

    /**
     * Create a ranking page.
     *
     * @param string[] $items statements of the teacher in the order of the list
     * @param array $settings
     * @return int[] ids of the statements in the order of the list
     */
    private function setup_page(array $items = [], array $settings = []): array {
        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->module = $generator->create_module('mootimeter', ['course' => $this->course->id]);
        $this->page = $generator->get_plugin_generator('mod_mootimeter')->create_page([
            'instance' => $this->module->id,
            'tool' => 'ranking',
        ]);
        $this->setAdminUser();
        $ranking = new ranking();
        $ranking->update_settings($this->page, $settings);
        $ranking->replace_items($this->page, array_map(fn(string $text): array => ['text' => $text], $items));
        return array_map('intval', array_keys($ranking->get_items($this->page)));
    }

    /**
     * Create a participant and make it the current user.
     *
     * @return \stdClass
     */
    private function participant(): \stdClass {
        $user = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $this->setUser($user);
        return $user;
    }

    /**
     * Statements of the teacher are ranked at once, statements of participants are collected first.
     */
    public function test_phases(): void {
        $this->resetAfterTest();
        $this->setup_page([], ['source' => ranking::SOURCE_PARTICIPANTS, 'itemsPerUser' => 1]);
        $ranking = new ranking();
        $this->assertSame(ranking::PHASE_COLLECT, $ranking->get_phase($this->page));

        $this->participant();
        $item = $ranking->suggest_item($this->page, '<b>Climate</b>');
        $this->assertSame('Climate', $item->text);
        $this->assertSame(1, (int) $item->suggested);
        $this->expect_conflict(fn() => $ranking->suggest_item($this->page, 'Energy'), 'toomanysuggestions');
        $this->participant();
        $this->expect_conflict(fn() => $ranking->suggest_item($this->page, 'CLIMATE'), 'duplicateitem');
        $ranking->suggest_item($this->page, 'Energy');
        $this->expect_conflict(fn() => $ranking->submit_response($this->page, [$item->id]), 'notranking');

        $this->setAdminUser();
        $ranking->update_settings($this->page, ['phase' => ranking::PHASE_RANK]);
        $this->assertSame(ranking::PHASE_RANK, $ranking->get_phase($this->page));
        $this->participant();
        $this->expect_conflict(fn() => $ranking->suggest_item($this->page, 'Water'), 'notcollecting');
        $ranking->submit_response($this->page, array_reverse(array_keys($ranking->get_items($this->page))));

        // The phase is locked once rankings exist.
        $this->setAdminUser();
        $this->expect_conflict(fn() => $ranking->update_settings($this->page, ['phase' => ranking::PHASE_COLLECT]), 'itemslocked');
    }

    /**
     * Assert that a call is rejected with a conflict.
     *
     * @param \Closure $call
     * @param string $errorcode
     */
    private function expect_conflict(\Closure $call, string $errorcode): void {
        try {
            $call();
            $this->fail('The call must be rejected with ' . $errorcode);
        } catch (conflict_exception $exception) {
            $this->assertSame($errorcode, $exception->errorcode);
        }
    }

    /**
     * Provide invalid rankings.
     *
     * @return array
     */
    public static function submit_response_invalid_provider(): array {
        return [
            'missing statement' => ['indexes' => [0, 1]],
            'duplicate statement' => ['indexes' => [0, 1, 1]],
            'unknown statement' => ['indexes' => [0, 1, -1]],
            'empty' => ['indexes' => []],
        ];
    }

    /**
     * A ranking must contain every statement exactly once.
     *
     * @param int[] $indexes indexes of the statements, -1 for an unknown one
     */
    #[DataProvider('submit_response_invalid_provider')]
    public function test_submit_response_invalid(array $indexes): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(['A', 'B', 'C']);
        $this->participant();

        $this->expectExceptionObject(new validation_exception('incompleteranking', 'mootimetertool_ranking'));
        (new ranking())->submit_response($this->page, array_map(fn(int $index): int => $ids[$index] ?? -1, $indexes));
    }

    /**
     * A repeated ranking replaces the previous one, ranking counts as answering.
     */
    public function test_submit_response(): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(['A', 'B', 'C']);
        $user = $this->participant();
        $ranking = new ranking();

        $ranking->submit_response($this->page, [$ids[2], $ids[0], $ids[1]]);
        $response = $ranking->submit_response($this->page, [$ids[1], $ids[2], $ids[0]]);

        $this->assertSame([$ids[1], $ids[2], $ids[0]], $response['itemids']);
        $this->assertCount(3, $ranking->get_answers('mootimetertool_ranking_answers', $this->page->id));
        $progress = (new completion_calculator())->calculate((int) $this->module->id, (int) $user->id);
        $this->assertSame([1, 0], [$progress['answered'], $progress['correct']]);
    }

    /**
     * With the correct order, only exactly correct rankings complete the page as correct.
     */
    public function test_correct_order(): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(['First', 'Second', 'Third'], ['useCorrectOrder' => true]);
        $ranking = new ranking();
        $correct = $this->participant();
        $ranking->submit_response($this->page, $ids);
        $wrong = $this->participant();
        $ranking->submit_response($this->page, [$ids[0], $ids[2], $ids[1]]);

        $this->assertSame([(int) $this->page->id], $ranking->get_correct_pageids([(int) $this->page->id], (int) $correct->id));
        $this->assertSame([], $ranking->get_correct_pageids([(int) $this->page->id], (int) $wrong->id));

        $results = $ranking->calculate_results($this->page);
        $this->assertSame(1, $results['fullyCorrect']);
        $this->assertSame(['First', 'Second', 'Third'], array_column($results['items'], 'text'));
        $this->assertSame([2, 1, 1], array_column($results['items'], 'correctCount'));
        $this->assertSame([1.0, 2.5, 2.5], array_column($results['items'], 'averagePosition'));
        $this->assertSame([1, 2, 3], array_column($results['items'], 'correctPosition'));
    }

    /**
     * Without correct order the group ranking follows the average place.
     */
    public function test_calculate_results(): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(['A', 'B', 'C']);
        $ranking = new ranking();
        foreach ([[2, 1, 0], [2, 0, 1]] as $order) {
            $this->participant();
            $ranking->submit_response($this->page, array_map(fn(int $index): int => $ids[$index], $order));
        }

        $results = $ranking->calculate_results($this->page);
        // Ties keep the order of the list.
        $this->assertSame(['C', 'A', 'B'], array_column($results['items'], 'text'));
        $this->assertSame([1.0, 2.5, 2.5], array_column($results['items'], 'averagePosition'));
        $this->assertNull($results['fullyCorrect']);
        $this->assertNull($results['items'][0]['correctPosition']);
    }

    /**
     * Once rankings exist, the statements can only be corrected.
     */
    public function test_replace_items_locked(): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(['A', 'B']);
        $ranking = new ranking();
        $this->participant();
        $ranking->submit_response($this->page, $ids);
        $this->setAdminUser();

        $ranking->replace_items($this->page, [['id' => $ids[0], 'text' => 'A!'], ['id' => $ids[1], 'text' => 'B']]);
        $this->assertSame(['A!', 'B'], array_values(array_column($ranking->get_items($this->page), 'text')));

        $this->expect_conflict(
            fn() => $ranking->replace_items($this->page, [['id' => $ids[1], 'text' => 'B'], ['id' => $ids[0], 'text' => 'A']]),
            'itemslocked'
        );
        $this->expect_conflict(fn() => $ranking->delete_item($this->page, $ranking->get_item($this->page, $ids[0])), 'itemslocked');
    }

    /**
     * Participants get the statements in a pseudo-random order of their own before they ranked, then in their ranking.
     */
    public function test_export_page_data_order(): void {
        global $PAGE;
        $this->resetAfterTest();
        $ids = $this->setup_page(array_map(fn(int $i): string => "Statement $i", range(1, 12)));
        $ranking = new ranking();

        $orders = [];
        foreach ([1, 2] as $ignored) {
            $this->participant();
            $PAGE = new \moodle_page();
            $access = access::for_page($this->page);
            $data = $ranking->export_page_data($access);
            // Participants get public ids, they do not reveal the order the statements were written in.
            $orders[] = array_map(fn(int $id): int => $ranking->resolve_item_id($access, $id), array_column($data['items'], 'id'));
            $this->assertEqualsCanonicalizing($ids, end($orders));
            $this->assertEmpty(array_intersect($ids, array_column($data['items'], 'id')));
        }
        $this->assertNotSame($orders[0], $orders[1]);

        $ranking->submit_response($this->page, array_reverse($ids));
        $PAGE = new \moodle_page();
        $access = access::for_page($this->page);
        $data = $ranking->export_page_data($access);
        $public = array_map(fn(int $id): int => $ranking->export_item_id($access, $id), array_reverse($ids));
        $this->assertSame($public, array_column($data['items'], 'id'));
        $this->assertSame($public, $data['ownRanking']);
    }

    /**
     * The course reset deletes the rankings and the suggestions and starts collecting again.
     */
    public function test_reset_userdata(): void {
        global $DB;
        $this->resetAfterTest();
        $this->setup_page(['Teacher statement'], ['source' => ranking::SOURCE_PARTICIPANTS]);
        $ranking = new ranking();
        $this->participant();
        $ranking->suggest_item($this->page, 'Suggestion');
        $this->setAdminUser();
        $ranking->update_settings($this->page, ['phase' => ranking::PHASE_RANK]);
        $this->participant();
        $ranking->submit_response($this->page, array_keys($ranking->get_items($this->page)));

        $ranking->reset_userdata((object) ['courseid' => $this->course->id]);

        $this->assertSame(['Teacher statement'], array_values(array_column($ranking->get_items($this->page), 'text')));
        $this->assertFalse($DB->record_exists('mootimetertool_ranking_answers', ['pageid' => $this->page->id]));
        $this->assertSame(ranking::PHASE_COLLECT, $ranking->get_phase($this->page));
    }

    /**
     * The CSV export contains the group ranking and the anonymous rankings.
     */
    public function test_export_results_csv(): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(['A', 'B'], ['useCorrectOrder' => true]);
        $ranking = new ranking();
        $ranking->set_tool_config($this->page, 'anonymousmode', '1');
        $this->participant();
        $ranking->submit_response($this->page, [$ids[1], $ids[0]]);

        $context = \core\context\module::instance($this->module->cmid);
        [$summary, $rankings] = $ranking->export_results_csv($this->page, $context, access::for_page($this->page));

        $this->assertSame([[1, 'B', 1.0, 2], [2, 'A', 2.0, 1]], $summary['rows']);
        $this->assertSame([[get_string('anonymous_name', 'mod_mootimeter'), 'B > A', '']], $rankings['rows']);
    }

    /**
     * Votes are limited per direction, can be changed and withdrawn, and the scores order the result.
     */
    public function test_votes(): void {
        $this->resetAfterTest();
        $ids = $this->setup_page(
            ['A', 'B', 'C'],
            ['method' => ranking::METHOD_VOTES, 'upvotesPerUser' => 1, 'downvotesPerUser' => 0]
        );
        $ranking = new ranking();
        $item = fn(int $index): \stdClass => $ranking->get_item($this->page, $ids[$index]);

        $user = $this->participant();
        $ranking->vote($this->page, $item(1), 1);
        $this->expect_conflict(fn() => $ranking->vote($this->page, $item(0), 1), 'noupvotesleft');
        $ranking->vote($this->page, $item(0), -1);
        $ranking->vote($this->page, $item(2), -1);
        $this->expect_conflict(fn() => $ranking->submit_response($this->page, $ids), 'wrongmethod');

        // Changing the up vote to a down vote frees it.
        $ranking->vote($this->page, $item(1), -1);
        $ranking->vote($this->page, $item(2), 1);
        $this->participant();
        $ranking->vote($this->page, $item(2), 1);
        $ranking->vote($this->page, $item(1), 0);

        $results = $ranking->calculate_results($this->page);
        $this->assertSame(['C', 'A', 'B'], array_column($results['items'], 'text'));
        $this->assertSame([2, -1, -1], array_column($results['items'], 'score'));
        $this->assertSame([2, 0, 0], array_column($results['items'], 'up'));
        $this->assertSame(2, $results['responses']);
        $response = $ranking->get_responses($this->page)[(int) $user->id];
        $this->assertEquals([$ids[2] => 1, $ids[0] => -1, $ids[1] => -1], $response['values']);
        $this->assertSame($ids[2], $response['itemids'][0]);

        $this->expectExceptionObject(new validation_exception('invalidvote', 'mootimetertool_ranking'));
        $ranking->vote($this->page, $item(0), 2);
    }

    /**
     * Participants can not vote for their own suggestions, the method is locked once votes exist.
     */
    public function test_votes_own_and_locked(): void {
        $this->resetAfterTest();
        $this->setup_page([], ['method' => ranking::METHOD_VOTES, 'source' => ranking::SOURCE_PARTICIPANTS]);
        $ranking = new ranking();
        $this->participant();
        $own = $ranking->suggest_item($this->page, 'Mine');
        $this->setAdminUser();
        $other = $ranking->add_item($this->page, 'Teacher');
        $ranking->update_settings($this->page, ['phase' => ranking::PHASE_RANK]);

        $this->setUser((int) $own->usermodified);
        $this->expect_conflict(fn() => $ranking->vote($this->page, $own, 1), 'ownitem');
        $ranking->vote($this->page, $other, 1);

        // With the option, participants may vote for their own suggestions.
        $this->setAdminUser();
        $ranking->update_settings($this->page, ['allowOwnVotes' => true]);
        $this->setUser((int) $own->usermodified);
        $ranking->vote($this->page, $own, -1);
        $this->assertSame(-1, $ranking->get_scores($this->page)[(int) $own->id]['score']);

        $this->setAdminUser();
        $this->expect_conflict(fn() => $ranking->update_settings($this->page, ['method' => ranking::METHOD_ORDER]), 'itemslocked');
        $this->assertFalse($ranking->uses_correct_order($this->page));
    }

    /**
     * Moderators add statements until rankings exist and correct them also afterwards.
     */
    public function test_add_and_update_item(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $ranking = new ranking();

        $first = $ranking->add_item($this->page, 'First');
        $second = $ranking->add_item($this->page, 'Second');
        $this->expect_conflict(fn() => $ranking->add_item($this->page, 'first'), 'duplicateitem');
        $this->assertSame(0, (int) $first->suggested);
        $this->assertSame(['First', 'Second'], array_values(array_column($ranking->get_items($this->page), 'text')));

        $this->participant();
        $ranking->submit_response($this->page, [$second->id, $first->id]);
        $this->setAdminUser();
        $this->expect_conflict(fn() => $ranking->add_item($this->page, 'Third'), 'itemslocked');
        $this->assertSame('First!', $ranking->update_item($this->page, $first, 'First!')->text);
    }

    /**
     * Deleting the page deletes the statements and rankings.
     */
    public function test_delete_page(): void {
        global $DB;
        $this->resetAfterTest();
        $ids = $this->setup_page(['A', 'B']);
        $this->participant();
        (new ranking())->submit_response($this->page, $ids);

        (new helper())->delete_page($this->page);

        $this->assertFalse($DB->record_exists('mootimetertool_ranking_items', ['pageid' => $this->page->id]));
        $this->assertFalse($DB->record_exists('mootimetertool_ranking_answers', ['pageid' => $this->page->id]));
    }
}
