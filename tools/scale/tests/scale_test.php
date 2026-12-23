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

use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\helper;
use mod_mootimeter\local\access;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Tests for the ratings and statistics of scale pages.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(scale::class)]
final class scale_test extends \advanced_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var \stdClass The scale page. */
    private \stdClass $page;

    /** @var int[] Ids of the two statements. */
    private array $statementids;

    /**
     * Create a scale page with two statements.
     */
    private function setup_page(): void {
        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $module = $generator->create_module('mootimeter', ['course' => $this->course->id]);
        $this->page = $generator->get_plugin_generator('mod_mootimeter')->create_page([
            'instance' => $module->id,
            'tool' => 'scale',
        ]);
        $scale = new scale();
        $first = array_key_first($scale->get_statements($this->page));
        $scale->replace_statements($this->page, [['id' => $first, 'text' => 'Fractions'], ['text' => 'Decimals']]);
        $this->statementids = array_keys($scale->get_statements($this->page));
    }

    /**
     * Rate the statements as a new participant.
     *
     * @param int[] $values value per statement in the order of the statements
     * @return \stdClass the participant
     */
    private function rate(array $values): \stdClass {
        $user = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $this->setUser($user);
        $ratings = [];
        foreach ($values as $index => $value) {
            $ratings[] = ['statementId' => $this->statementids[$index], 'value' => $value];
        }
        (new scale())->submit_response($this->page, $ratings);
        return $user;
    }

    /**
     * Provide ratings and their statistics.
     *
     * @return array
     */
    public static function calculate_statistics_provider(): array {
        return [
            'no ratings' => ['values' => [], 'counts' => [0, 0, 0, 0, 0], 'mean' => null, 'median' => null],
            'odd count' => ['values' => [5, 1, 4], 'counts' => [1, 0, 0, 1, 1], 'mean' => 3.33, 'median' => 4.0],
            'even count' => ['values' => [2, 5, 3, 5], 'counts' => [0, 1, 1, 0, 2], 'mean' => 3.75, 'median' => 4.0],
            'even count between values' => ['values' => [1, 2], 'counts' => [1, 1, 0, 0, 0], 'mean' => 1.5, 'median' => 1.5],
        ];
    }

    /**
     * The distribution, mean and median of ratings.
     *
     * @param int[] $values
     * @param int[] $counts
     * @param float|null $mean
     * @param float|null $median
     */
    #[DataProvider('calculate_statistics_provider')]
    public function test_calculate_statistics(array $values, array $counts, ?float $mean, ?float $median): void {
        $statistics = scale::calculate_statistics($values, 1, 5);
        $this->assertSame($counts, $statistics['counts']);
        $this->assertSame(count($values), $statistics['count']);
        $this->assertSame($mean, $statistics['mean']);
        $this->assertSame($median, $statistics['median']);
    }

    /**
     * A new page has one statement without text and the scale from 1 to 5.
     */
    public function test_new_page(): void {
        $this->resetAfterTest();
        $generator = $this->getDataGenerator();
        $module = $generator->create_module('mootimeter', ['course' => $generator->create_course()->id]);
        $page = $generator->get_plugin_generator('mod_mootimeter')->create_page(['instance' => $module->id, 'tool' => 'scale']);

        $scale = new scale();
        $this->assertSame([1, 5], $scale->get_range($page));
        $this->assertSame([''], array_column($scale->get_statements($page), 'text'));
    }

    /**
     * A repeated submission replaces the previous ratings.
     */
    public function test_submit_response_replaces(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $user = $this->rate([2, 4]);
        $scale = new scale();

        $scale->submit_response($this->page, [['statementId' => $this->statementids[1], 'value' => 5]]);

        $response = $scale->get_responses($this->page)[(int) $user->id];
        $this->assertSame([$this->statementids[1] => 5], $response['values']);
        $this->assertSame([(int) $user->id], (new helper())->get_answering_userids($this->page));
    }

    /**
     * Provide invalid submissions.
     *
     * @return array
     */
    public static function submit_response_invalid_provider(): array {
        return [
            'out of range' => ['ratings' => [[0, 6]], 'requireall' => false, 'error' => 'outofrange'],
            'below range' => ['ratings' => [[0, 0]], 'requireall' => false, 'error' => 'outofrange'],
            'no integer' => ['ratings' => [[0, 2.5]], 'requireall' => false, 'error' => 'outofrange'],
            'string' => ['ratings' => [[0, '3']], 'requireall' => false, 'error' => 'outofrange'],
            'unknown statement' => ['ratings' => [[-1, 3]], 'requireall' => false, 'error' => 'unknownstatement'],
            'nothing' => ['ratings' => [], 'requireall' => false, 'error' => 'atleastonerating'],
            'not all' => ['ratings' => [[0, 3]], 'requireall' => true, 'error' => 'allstatementsrequired'],
        ];
    }

    /**
     * Invalid submissions are rejected.
     *
     * @param array $ratings pairs of statement index (-1 for an unknown statement) and value
     * @param bool $requireall
     * @param string $error
     */
    #[DataProvider('submit_response_invalid_provider')]
    public function test_submit_response_invalid(array $ratings, bool $requireall, string $error): void {
        $this->resetAfterTest();
        $this->setup_page();
        $scale = new scale();
        $scale->update_settings($this->page, ['requireAll' => $requireall]);
        $this->setUser($this->getDataGenerator()->create_and_enrol($this->course, 'student'));

        $values = array_map(fn(array $rating): array => [
            'statementId' => $rating[0] < 0 ? -1 : $this->statementids[$rating[0]],
            'value' => $rating[1],
        ], $ratings);
        try {
            $scale->submit_response($this->page, $values);
            $this->fail('The submission must be rejected.');
        } catch (validation_exception $exception) {
            $this->assertSame($error, $exception->errorcode);
        }
        $this->assertFalse($scale->has_answers($this->page));
    }

    /**
     * Ratings are rejected once the submission is closed.
     */
    public function test_submit_response_closed(): void {
        $this->resetAfterTest();
        $this->setup_page();
        (new helper())->set_submission_open($this->page, false);

        $this->expectException(conflict_exception::class);
        $this->rate([3]);
    }

    /**
     * The range can not be changed once ratings exist, the labels can.
     */
    public function test_update_settings(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $scale = new scale();

        $scale->update_settings($this->page, ['min' => 0, 'max' => 10, 'labelMin' => '<b>never</b>', 'requireAll' => true]);
        $this->assertSame([0, 10], $scale->get_range($this->page));
        $this->assertSame('never', helper::get_tool_config($this->page, 'labelmin'));
        $this->assertTrue($scale->requires_all($this->page));

        try {
            $scale->update_settings($this->page, ['min' => 5, 'max' => 5]);
            $this->fail('An empty range must be rejected.');
        } catch (validation_exception $exception) {
            $this->assertSame('scaleinvalid', $exception->errorcode);
        }

        $this->rate([3, 7]);
        $scale->update_settings($this->page, ['min' => 0, 'max' => 10, 'labelMax' => 'always']);
        $this->assertSame('always', helper::get_tool_config($this->page, 'labelmax'));
        $this->expectException(conflict_exception::class);
        $scale->update_settings($this->page, ['max' => 7]);
    }

    /**
     * Removing a statement deletes its ratings, the other statements keep theirs.
     */
    public function test_replace_statements(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $this->rate([1, 2]);
        $scale = new scale();

        $scale->replace_statements($this->page, [['id' => $this->statementids[1], 'text' => 'Decimals!'], ['text' => 'Percent']]);

        $statements = array_values($scale->get_statements($this->page));
        $this->assertSame(['Decimals!', 'Percent'], array_column($statements, 'text'));
        $this->assertSame((int) $this->statementids[1], (int) $statements[0]->id);
        $answers = $scale->get_answers('mootimetertool_scale_answers', $this->page->id);
        $this->assertSame([(int) $this->statementids[1]], array_map('intval', array_column($answers, 'statementid')));

        $this->expectException(validation_exception::class);
        $scale->replace_statements($this->page, []);
    }

    /**
     * Statements of other pages can not be kept.
     */
    public function test_replace_statements_unknown(): void {
        $this->resetAfterTest();
        $this->setup_page();

        $this->expectException(validation_exception::class);
        (new scale())->replace_statements($this->page, [['id' => $this->statementids[0] + 1000, 'text' => 'Other']]);
    }

    /**
     * The results contain the statistics per statement for moderators.
     */
    public function test_export_results(): void {
        global $PAGE;
        $this->resetAfterTest();
        $this->setup_page();
        $this->rate([1, 5]);
        $this->rate([2, 5]);
        $teacher = $this->getDataGenerator()->create_and_enrol($this->course, 'editingteacher');
        $this->setUser($teacher);
        // The enrolment may have set up the theme already, a request starts with a fresh page.
        $PAGE = new \moodle_page();

        $results = (new scale())->export_results(access::for_page($this->page));

        $this->assertTrue($results['available']);
        $this->assertSame(['Fractions', 'Decimals'], array_column($results['statements'], 'label'));
        $this->assertSame([1, 1, 0, 0, 0], $results['statements'][0]['counts']);
        $this->assertSame(1.5, $results['statements'][0]['mean']);
        $this->assertSame(5.0, $results['statements'][1]['median']);
    }

    /**
     * The CSV export contains the statistics and, without names and times in the anonymous mode, the ratings.
     */
    public function test_export_results_csv(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $this->setAdminUser();
        (new scale())->set_tool_config($this->page, 'anonymousmode', '1');
        $this->rate([4]);

        $context = \core\context\module::instance(helper::get_cm_by_page($this->page)->id);
        [$summary, $ratings] = (new scale())->export_results_csv($this->page, $context, access::for_page($this->page));

        $this->assertSame(['Fractions', 1, 4.0, 4.0, 0, 0, 0, 1, 0], $summary['rows'][0]);
        $this->assertSame(
            [[get_string('anonymous_name', 'mod_mootimeter'), 'Fractions', 4, '']],
            $ratings['rows']
        );
    }

    /**
     * Deleting the page deletes the statements and ratings.
     */
    public function test_delete_page(): void {
        global $DB;
        $this->resetAfterTest();
        $this->setup_page();
        $this->rate([3, 3]);

        (new helper())->delete_page($this->page);

        $this->assertFalse($DB->record_exists('mootimetertool_scale_statements', ['pageid' => $this->page->id]));
        $this->assertFalse($DB->record_exists('mootimetertool_scale_answers', ['pageid' => $this->page->id]));
    }
}
