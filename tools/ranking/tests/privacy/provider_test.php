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

namespace mootimetertool_ranking\privacy;

use core\context\module as context_module;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use core_privacy\tests\provider_testcase;
use mod_mootimeter\privacy\provider as mootimeter_provider;
use mootimetertool_ranking\ranking;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the privacy provider of the ranking tool.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(provider::class)]
final class provider_test extends provider_testcase {
    /** @var \stdClass The ranking page. */
    private \stdClass $page;

    /** @var context_module Context of the activity. */
    private context_module $context;

    /** @var \stdClass The participant who suggested a statement. */
    private \stdClass $author;

    /** @var \stdClass The participant who ranked. */
    private \stdClass $ranker;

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
            'tool' => 'ranking',
        ]);
        $ranking = new ranking();
        $ranking->update_settings($this->page, ['source' => ranking::SOURCE_PARTICIPANTS]);
        $ranking->replace_items($this->page, [['text' => 'Teacher']]);
        $this->author = $generator->create_and_enrol($course, 'student');
        $this->ranker = $generator->create_and_enrol($course, 'student');
        $this->setUser($this->author);
        $ranking->suggest_item($this->page, 'Suggestion');
        $this->setAdminUser();
        $ranking->update_settings($this->page, ['phase' => ranking::PHASE_RANK]);
        $this->setUser($this->ranker);
        $ranking->submit_response($this->page, array_reverse(array_keys($ranking->get_items($this->page))));
    }

    /**
     * Authors of suggestions and participants who ranked are found, the teacher is not.
     */
    public function test_get_contexts_and_users(): void {
        foreach ([$this->author, $this->ranker] as $user) {
            $contextids = mootimeter_provider::get_contexts_for_userid($user->id)->get_contextids();
            $this->assertEquals([$this->context->id], array_values(array_unique($contextids)));
        }

        $userlist = new userlist($this->context, 'mod_mootimeter');
        mootimeter_provider::get_users_in_context($userlist);
        $this->assertEqualsCanonicalizing([$this->author->id, $this->ranker->id], $userlist->get_userids());
    }

    /**
     * Suggestions and rankings are exported.
     */
    public function test_export_user_data(): void {
        $path = [
            get_string('privacy:pagepath', 'mod_mootimeter', $this->page->id),
            get_string('privacy:rankingpath', 'mootimetertool_ranking'),
        ];

        mootimeter_provider::export_user_data(new approved_contextlist($this->author, 'mod_mootimeter', [$this->context->id]));
        $this->assertSame('Suggestion', writer::with_context($this->context)->get_data($path)->suggestions[0]['statement']);

        writer::reset();
        mootimeter_provider::export_user_data(new approved_contextlist($this->ranker, 'mod_mootimeter', [$this->context->id]));
        $this->assertSame(['Suggestion', 'Teacher'], writer::with_context($this->context)->get_data($path)->ranking);
    }

    /**
     * Deleting the author keeps the ranked suggestion without author.
     */
    public function test_delete_data_for_user(): void {
        global $DB;

        mootimeter_provider::delete_data_for_user(new approved_contextlist($this->author, 'mod_mootimeter', [$this->context->id]));
        $this->assertTrue($DB->record_exists('mootimetertool_ranking_items', ['text' => 'Suggestion', 'usermodified' => 0]));

        mootimeter_provider::delete_data_for_user(new approved_contextlist($this->ranker, 'mod_mootimeter', [$this->context->id]));
        $this->assertFalse($DB->record_exists('mootimetertool_ranking_answers', ['pageid' => $this->page->id]));
    }
}
