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

namespace mootimetertool_qanda\privacy;

use core\context\module as context_module;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use core_privacy\tests\provider_testcase;
use mod_mootimeter\privacy\provider as mootimeter_provider;
use mootimetertool_qanda\qanda;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the privacy provider of the Q&A wall tool.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(provider::class)]
final class provider_test extends provider_testcase {
    /** @var \stdClass The Q&A page. */
    private \stdClass $page;

    /** @var context_module Context of the activity. */
    private context_module $context;

    /** @var \stdClass The participant who asked. */
    private \stdClass $author;

    /** @var \stdClass The participant who voted. */
    private \stdClass $voter;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest();
        $generator = $this->getDataGenerator();
        $course = $generator->create_course();
        $module = $generator->create_module('mootimeter', ['course' => $course->id]);
        $this->context = context_module::instance($module->cmid);
        $this->setAdminUser();
        $this->page = $generator->get_plugin_generator('mod_mootimeter')->create_page([
            'instance' => $module->id,
            'tool' => 'qanda',
        ]);
        $qanda = new qanda();
        $this->author = $generator->create_and_enrol($course, 'student');
        $this->voter = $generator->create_and_enrol($course, 'student');
        $this->setUser($this->author);
        $question = $qanda->submit_question($this->page, 'Why?');
        $this->setUser($this->voter);
        $qanda->vote($this->page, $question, 1);
    }

    /**
     * Authors and voters are found.
     */
    public function test_get_contexts_and_users(): void {
        foreach ([$this->author, $this->voter] as $user) {
            $contextids = mootimeter_provider::get_contexts_for_userid($user->id)->get_contextids();
            $this->assertEquals([$this->context->id], array_values(array_unique($contextids)));
        }

        $userlist = new userlist($this->context, 'mod_mootimeter');
        mootimeter_provider::get_users_in_context($userlist);
        $this->assertEqualsCanonicalizing([$this->author->id, $this->voter->id], $userlist->get_userids());
    }

    /**
     * Questions and votes are exported.
     */
    public function test_export_user_data(): void {
        $path = [
            get_string('privacy:pagepath', 'mod_mootimeter', $this->page->id),
            get_string('privacy:questionspath', 'mootimetertool_qanda'),
        ];

        mootimeter_provider::export_user_data(new approved_contextlist($this->author, 'mod_mootimeter', [$this->context->id]));
        $data = writer::with_context($this->context)->get_data($path);
        $this->assertSame('Why?', $data->questions[0]['question']);
        $this->assertSame([], $data->votes);

        writer::reset();
        mootimeter_provider::export_user_data(new approved_contextlist($this->voter, 'mod_mootimeter', [$this->context->id]));
        $data = writer::with_context($this->context)->get_data($path);
        $this->assertSame([['question' => 'Why?', 'votes' => 1]], $data->votes);
    }

    /**
     * Deleting the author deletes the question with the votes for it.
     */
    public function test_delete_data_for_user(): void {
        global $DB;

        mootimeter_provider::delete_data_for_user(new approved_contextlist($this->author, 'mod_mootimeter', [$this->context->id]));

        $this->assertFalse($DB->record_exists('mootimetertool_qanda_questions', ['pageid' => $this->page->id]));
        $this->assertFalse($DB->record_exists('mootimetertool_qanda_votes', ['pageid' => $this->page->id]));
    }
}
