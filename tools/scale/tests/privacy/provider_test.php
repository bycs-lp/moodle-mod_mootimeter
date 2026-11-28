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

namespace mootimetertool_scale\privacy;

use core\context\module as context_module;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use core_privacy\tests\provider_testcase;
use mod_mootimeter\privacy\provider as mootimeter_provider;
use mootimetertool_scale\scale;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the privacy provider of the scale tool.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(provider::class)]
final class provider_test extends provider_testcase {
    /** @var \stdClass The scale page. */
    private \stdClass $page;

    /** @var context_module Context of the activity. */
    private context_module $context;

    /** @var \stdClass[] Two participants who rated. */
    private array $users;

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
            'tool' => 'scale',
        ]);
        $scale = new scale();
        $scale->replace_statements($this->page, [['text' => 'Fractions']]);
        $statementid = array_key_first($scale->get_statements($this->page));

        foreach ([2, 5] as $value) {
            $user = $generator->create_and_enrol($course, 'student');
            $this->setUser($user);
            $scale->submit_response($this->page, [['statementId' => $statementid, 'value' => $value]]);
            $this->users[] = $user;
        }
    }

    /**
     * The contexts and users with ratings are found.
     */
    public function test_get_contexts_and_users(): void {
        $contextids = mootimeter_provider::get_contexts_for_userid($this->users[0]->id)->get_contextids();
        $this->assertEquals([$this->context->id], $contextids);

        $userlist = new userlist($this->context, 'mod_mootimeter');
        mootimeter_provider::get_users_in_context($userlist);
        $this->assertEqualsCanonicalizing(array_column($this->users, 'id'), $userlist->get_userids());
    }

    /**
     * The ratings are exported with the statement.
     */
    public function test_export_user_data(): void {
        mootimeter_provider::export_user_data(new approved_contextlist($this->users[0], 'mod_mootimeter', [$this->context->id]));

        $path = [
            get_string('privacy:pagepath', 'mod_mootimeter', $this->page->id),
            get_string('privacy:ratingspath', 'mootimetertool_scale'),
        ];
        $data = writer::with_context($this->context)->get_data($path);
        $this->assertEquals([['statement' => 'Fractions', 'rating' => 2]], $data->ratings);
    }

    /**
     * Deleting the data of a user keeps the ratings of others.
     */
    public function test_delete_data_for_user(): void {
        global $DB;

        mootimeter_provider::delete_data_for_user(
            new approved_contextlist($this->users[0], 'mod_mootimeter', [$this->context->id])
        );

        $this->assertSame(
            [(int) $this->users[1]->id],
            array_map('intval', $DB->get_fieldset_select('mootimetertool_scale_answers', 'usermodified', '1 = 1'))
        );
    }
}
