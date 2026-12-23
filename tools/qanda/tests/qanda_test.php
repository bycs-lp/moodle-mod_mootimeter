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

use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\helper;
use mod_mootimeter\local\access;
use mod_mootimeter\local\completion_calculator;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Tests for the questions and votes of Q&A walls.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(qanda::class)]
final class qanda_test extends \advanced_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var \stdClass The mootimeter module record. */
    private \stdClass $module;

    /** @var \stdClass The Q&A page. */
    private \stdClass $page;

    /**
     * Create a Q&A page.
     *
     * @param array $settings settings of the page
     */
    private function setup_page(array $settings = []): void {
        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->module = $generator->create_module('mootimeter', ['course' => $this->course->id]);
        $this->page = $generator->get_plugin_generator('mod_mootimeter')->create_page([
            'instance' => $this->module->id,
            'tool' => 'qanda',
        ]);
        (new qanda())->update_settings($this->page, $settings);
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
     * Ask a question as a new participant.
     *
     * @param string $text
     * @return \stdClass the question
     */
    private function ask(string $text = 'Why?'): \stdClass {
        $this->participant();
        return (new qanda())->submit_question($this->page, $text);
    }

    /**
     * Provide invalid questions.
     *
     * @return array
     */
    public static function submit_question_invalid_provider(): array {
        return [
            'empty' => ['text' => '  <b></b> ', 'error' => 'emptyquestion'],
            'too long' => ['text' => str_repeat('x', 11), 'error' => 'questiontoolong'],
        ];
    }

    /**
     * Invalid questions are rejected.
     *
     * @param string $text
     * @param string $error
     */
    #[DataProvider('submit_question_invalid_provider')]
    public function test_submit_question_invalid(string $text, string $error): void {
        $this->resetAfterTest();
        $this->setup_page(['maxLength' => 10]);

        $this->expectExceptionObject(new validation_exception($error, 'mootimetertool_qanda', 10));
        $this->ask($text);
    }

    /**
     * The number of questions per participant can be limited, tags are removed.
     */
    public function test_submit_question_limit(): void {
        $this->resetAfterTest();
        $this->setup_page(['questionsPerUser' => 1]);
        $qanda = new qanda();

        $question = $this->ask('<i>Why</i> now?');
        $this->assertSame('Why now?', $question->text);
        $this->assertSame(0, (int) $question->votes);

        $this->expectException(conflict_exception::class);
        $qanda->submit_question($this->page, 'Again?');
    }

    /**
     * Votes are limited per question and per page, withdrawing gives the votes back.
     */
    public function test_vote_limits(): void {
        $this->resetAfterTest();
        $this->setup_page(['votesPerUser' => 3, 'votesPerQuestion' => 2]);
        $first = $this->ask('First?');
        $second = $this->ask('Second?');
        $this->participant();
        $qanda = new qanda();

        $this->assertSame(2, (int) $qanda->vote($this->page, $first, 2)->votes);
        try {
            $qanda->vote($this->page, $second, 2);
            $this->fail('The budget must be exceeded.');
        } catch (conflict_exception $exception) {
            $this->assertSame('novotesleft', $exception->errorcode);
        }
        $this->assertSame(1, (int) $qanda->vote($this->page, $second, 1)->votes);

        $this->expectExceptionObject(new validation_exception('invalidweight', 'mootimetertool_qanda', 2));
        $qanda->vote($this->page, $first, 3);
    }

    /**
     * Withdrawing votes is possible also when the budget is used up, the count is the sum of all voters.
     */
    public function test_vote_withdraw_and_count(): void {
        $this->resetAfterTest();
        $this->setup_page(['votesPerUser' => 1]);
        $question = $this->ask();
        $qanda = new qanda();

        $voters = [];
        foreach ([1, 2, 3] as $ignored) {
            $voters[] = $this->participant();
            $qanda->vote($this->page, $question, 1);
        }
        $this->assertSame(3, (int) $qanda->get_question($this->page, (int) $question->id)->votes);

        $this->setUser($voters[1]);
        $this->assertSame(2, (int) $qanda->vote($this->page, $question, 0)->votes);
        $this->assertSame([], $qanda->get_user_votes($this->page, (int) $voters[1]->id));
        $this->assertSame(3, (int) $qanda->vote($this->page, $question, 1)->votes);
    }

    /**
     * Provide votes that are not possible.
     *
     * @return array
     */
    public static function vote_conflict_provider(): array {
        return [
            'own question' => ['change' => [], 'own' => true, 'error' => 'ownquestion'],
            'answered' => ['change' => ['answered' => true], 'own' => false, 'error' => 'questionclosed'],
            'hidden' => ['change' => ['hidden' => true], 'own' => false, 'error' => 'questionclosed'],
        ];
    }

    /**
     * Participants can not vote for their own, answered or hidden questions.
     *
     * @param array $change change of the question before the vote
     * @param bool $own whether the author votes
     * @param string $error
     */
    #[DataProvider('vote_conflict_provider')]
    public function test_vote_conflict(array $change, bool $own, string $error): void {
        $this->resetAfterTest();
        $this->setup_page();
        $qanda = new qanda();
        $question = $qanda->update_question($this->page, $this->ask(), $change);
        if (!$own) {
            $this->participant();
        }

        $this->expectExceptionObject(new conflict_exception($error, 'mootimetertool_qanda'));
        $qanda->vote($this->page, $question, 1);
    }

    /**
     * With the option, participants may vote for their own questions, the budget still applies.
     */
    public function test_vote_own_allowed(): void {
        $this->resetAfterTest();
        $this->setup_page(['allowOwnVotes' => true, 'votesPerUser' => 1]);
        $qanda = new qanda();
        $question = $this->ask();

        $this->assertSame(1, (int) $qanda->vote($this->page, $question, 1)->votes);
        $this->assertTrue($qanda->get_settings($this->page)['allowOwnVotes']);
        $this->expectExceptionObject(new conflict_exception('novotesleft', 'mootimetertool_qanda'));
        $qanda->vote($this->page, $qanda->submit_question($this->page, 'Another?'), 1);
    }

    /**
     * Moderators may always vote for their own questions.
     */
    public function test_vote_own_moderator(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $teacher = $this->getDataGenerator()->create_and_enrol($this->course, 'editingteacher');
        $this->setUser($teacher);
        $qanda = new qanda();
        $question = $qanda->submit_question($this->page, 'Any questions?');

        $this->assertSame(1, (int) $qanda->vote($this->page, $question, 1, true)->votes);
    }

    /**
     * Voting is not possible once the submission is closed.
     */
    public function test_vote_closed(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $question = $this->ask();
        (new helper())->set_submission_open($this->page, false);
        $this->participant();

        $this->expectExceptionObject(new conflict_exception('submissionclosed', 'mod_mootimeter'));
        (new qanda())->vote($this->page, $question, 1);
    }

    /**
     * Asking and voting both count as answering the page.
     */
    public function test_respondents(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $question = $this->ask();
        $author = (int) $question->usermodified;
        $voter = $this->participant();
        (new qanda())->vote($this->page, $question, 1);

        $this->assertEqualsCanonicalizing([$author, (int) $voter->id], (new helper())->get_answering_userids($this->page));
        $progress = (new completion_calculator())->calculate((int) $this->module->id, (int) $voter->id);
        $this->assertSame(1, $progress['answered']);
    }

    /**
     * Deleting the data of a participant deletes the own questions with their votes and the own votes.
     */
    public function test_delete_answers_of_user(): void {
        global $DB;
        $this->resetAfterTest();
        $this->setup_page();
        $qanda = new qanda();
        $first = $this->ask('First?');
        $other = $this->ask('Other?');
        $user = $this->participant();
        $own = $qanda->submit_question($this->page, 'Own?');
        $qanda->vote($this->page, $first, 1);
        $this->setUser((int) $other->usermodified);
        $qanda->vote($this->page, $own, 1);
        $qanda->vote($this->page, $first, 1);

        $qanda->delete_answers($this->page, ['usermodified' => $user->id]);

        $questions = $qanda->get_questions($this->page);
        $this->assertSame(['First?', 'Other?'], array_values(array_column($questions, 'text')));
        $this->assertSame(1, (int) $questions[$first->id]->votes);
        $this->assertFalse($DB->record_exists('mootimetertool_qanda_votes', ['questionid' => $own->id]));
        $this->assertFalse($DB->record_exists('mootimetertool_qanda_votes', ['usermodified' => $user->id]));

        $qanda->delete_all_answers($this->page);
        $this->assertSame([], $qanda->get_questions($this->page));
        $this->assertFalse($DB->record_exists('mootimetertool_qanda_votes', ['pageid' => $this->page->id]));
    }

    /**
     * Pinned questions come first and answered ones last, then the order by votes or time. The anonymous mode only orders by
     * votes.
     */
    public function test_sort_questions(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $qanda = new qanda();
        $this->ask('Old');
        $answered = $this->ask('Answered');
        $popular = $this->ask('Popular');
        $this->ask('New');
        $pinned = $this->ask('Pinned');
        $this->participant();
        $qanda->vote($this->page, $popular, 1);
        $qanda->vote($this->page, $answered, 1);
        $qanda->update_question($this->page, $pinned, ['pinned' => true]);
        $qanda->update_question($this->page, $answered, ['answered' => true]);
        $texts = fn(string $order): array => array_column(
            $qanda->sort_questions($this->page, $qanda->get_questions($this->page), $order),
            'text'
        );

        $this->assertSame(['Pinned', 'Popular', 'New', 'Old', 'Answered'], $texts(qanda::ORDER_TOP));
        $this->assertSame(['Pinned', 'New', 'Popular', 'Old', 'Answered'], $texts(qanda::ORDER_NEW));

        $qanda->set_tool_config($this->page, 'anonymousmode', '1');
        $anonymous = $texts(qanda::ORDER_NEW);
        $this->assertSame(['Pinned', 'Popular'], array_slice($anonymous, 0, 2));
        $this->assertEqualsCanonicalizing(['Old', 'New'], array_slice($anonymous, 2, 2));
        $this->assertSame('Answered', end($anonymous));
    }

    /**
     * Deleting a question deletes its votes, deleting the page everything.
     */
    public function test_delete_question_and_page(): void {
        global $DB;
        $this->resetAfterTest();
        $this->setup_page();
        $qanda = new qanda();
        $question = $this->ask();
        $kept = $this->ask('Kept');
        $this->participant();
        $qanda->vote($this->page, $question, 1);
        $qanda->vote($this->page, $kept, 1);

        $qanda->delete_question($this->page, $question);
        $this->assertSame([(int) $kept->id], array_keys($qanda->get_questions($this->page)));
        $this->assertSame(1, $DB->count_records('mootimetertool_qanda_votes', ['pageid' => $this->page->id]));

        (new helper())->delete_page($this->page);
        $this->assertFalse($DB->record_exists('mootimetertool_qanda_questions', ['pageid' => $this->page->id]));
        $this->assertFalse($DB->record_exists('mootimetertool_qanda_votes', ['pageid' => $this->page->id]));
    }

    /**
     * The CSV export lists the questions without names and times in the anonymous mode.
     */
    public function test_export_results_csv(): void {
        $this->resetAfterTest();
        $this->setup_page();
        $this->setAdminUser();
        $qanda = new qanda();
        $qanda->set_tool_config($this->page, 'anonymousmode', '1');
        $question = $this->ask('Anything?');
        $qanda->update_question($this->page, $question, ['answered' => true]);

        $context = \core\context\module::instance($this->module->cmid);
        [$section] = $qanda->export_results_csv($this->page, $context, access::for_page($this->page));

        $this->assertSame(
            [[get_string('anonymous_name', 'mod_mootimeter'), 'Anything?', 0, get_string('answered', 'mootimetertool_qanda'), '']],
            $section['rows']
        );
    }
}
