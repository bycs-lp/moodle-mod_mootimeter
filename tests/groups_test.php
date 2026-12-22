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

namespace mod_mootimeter;

use mod_mootimeter\exception\forbidden_exception;
use mod_mootimeter\local\access;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests that separate groups and guests can not see or change the contributions of others.
 *
 * @package    mod_mootimeter
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(access::class)]
#[CoversClass(helper::class)]
final class groups_test extends \advanced_testcase {
    /**
     * Participants in separate groups only see the questions and results of their own groups, teachers see all.
     */
    public function test_separate_groups(): void {
        global $PAGE;

        $this->resetAfterTest();
        $generator = $this->getDataGenerator();
        $course = $generator->create_course();
        $teacher = $generator->create_and_enrol($course, 'editingteacher');
        $student1 = $generator->create_and_enrol($course, 'student');
        $student2 = $generator->create_and_enrol($course, 'student');
        $group1 = $generator->create_group(['courseid' => $course->id]);
        $group2 = $generator->create_group(['courseid' => $course->id]);
        $generator->create_group_member(['groupid' => $group1->id, 'userid' => $student1->id]);
        $generator->create_group_member(['groupid' => $group2->id, 'userid' => $student2->id]);
        $module = $generator->create_module('mootimeter', ['course' => $course->id, 'groupmode' => SEPARATEGROUPS]);

        $this->setAdminUser();
        $mtmgenerator = $generator->get_plugin_generator('mod_mootimeter');
        $wordcloudpage = $mtmgenerator->create_page(['instance' => $module->id, 'tool' => 'wordcloud']);
        $qandapage = $mtmgenerator->create_page(['instance' => $module->id, 'tool' => 'qanda']);
        $helper = new helper();
        $helper->set_tool_config($wordcloudpage, 'showonteacherpermission', '1');
        $helper->set_tool_config($qandapage, 'showonteacherpermission', '1');

        $wordcloud = new \mootimetertool_wordcloud\wordcloud();
        $qanda = new \mootimetertool_qanda\qanda();
        foreach ([[$student1, 'Group one'], [$student2, 'Group two']] as [$student, $text]) {
            $this->setUser($student);
            $wordcloud->submit_answer($wordcloudpage, $text);
            $qanda->submit_question($qandapage, $text);
        }

        // A vote from the other group must not show up in the group of the question.
        $this->setUser($student2);
        $question = array_values(array_filter($qanda->get_questions($qandapage), fn($q) => $q->text === 'Group one'))[0];
        $qanda->vote($qandapage, $question, 1);

        $this->setUser($student1);
        $PAGE = new \moodle_page();
        $visible = $qanda->get_visible_questions(access::for_page($qandapage));
        $this->assertSame(0, (int) reset($visible)->votes);
        $words = $wordcloud->export_results(access::for_page($wordcloudpage))['words'];
        $this->assertSame(['Group one'], array_column($words, 'text'));
        $questions = $qanda->get_visible_questions(access::for_page($qandapage));
        $this->assertSame(['Group one'], array_values(array_column($questions, 'text')));
        // The download filters the same way, e.g. for moderators of one group.
        $context = \core\context\module::instance($module->cmid);
        [$terms, $answers] = $wordcloud->export_results_csv($wordcloudpage, $context, access::for_page($wordcloudpage));
        $this->assertSame([['Group one', 1]], $terms['rows']);
        $this->assertCount(1, $answers['rows']);
        [$section] = $qanda->export_results_csv($qandapage, $context, access::for_page($qandapage));
        $this->assertSame(['Group one'], array_column($section['rows'], 1));
        $this->assertSame(0, $section['rows'][0][2]);

        $this->setUser($teacher);
        $PAGE = new \moodle_page();
        $words = $wordcloud->export_results(access::for_page($wordcloudpage))['words'];
        $this->assertEqualsCanonicalizing(['Group one', 'Group two'], array_column($words, 'text'));
        $all = $qanda->get_visible_questions(access::for_page($qandapage));
        $this->assertCount(2, $all);
        $this->assertSame(1, (int) $all[$question->id]->votes);
    }

    /**
     * Suggestions of another group stay hidden: the same statement can be suggested in each group.
     */
    public function test_separate_groups_ranking_suggestions(): void {
        global $PAGE;

        $this->resetAfterTest();
        $generator = $this->getDataGenerator();
        $course = $generator->create_course();
        $teacher = $generator->create_and_enrol($course, 'editingteacher');
        $students = [];
        foreach ([1, 2] as $index) {
            $students[$index] = $generator->create_and_enrol($course, 'student');
            $group = $generator->create_group(['courseid' => $course->id]);
            $generator->create_group_member(['groupid' => $group->id, 'userid' => $students[$index]->id]);
        }
        $module = $generator->create_module('mootimeter', ['course' => $course->id, 'groupmode' => SEPARATEGROUPS]);

        $this->setAdminUser();
        $page = $generator->get_plugin_generator('mod_mootimeter')->create_page(['instance' => $module->id, 'tool' => 'ranking']);
        $ranking = new \mootimetertool_ranking\ranking();
        $ranking->update_settings($page, ['source' => \mootimetertool_ranking\ranking::SOURCE_PARTICIPANTS]);

        foreach ($students as $student) {
            $this->setUser($student);
            $PAGE = new \moodle_page();
            $ranking->suggest_item($page, 'Same', access::for_page($page));
        }
        $this->assertCount(2, $ranking->get_items($page));

        $this->setUser($teacher);
        $PAGE = new \moodle_page();
        try {
            $ranking->add_item($page, 'same', access::for_page($page));
            $this->fail('Teachers see the suggestions of all groups.');
        } catch (\mod_mootimeter\exception\conflict_exception $e) {
            $this->assertSame('duplicateitem', $e->errorcode);
        }
    }

    /**
     * Guests share one account, so they can not answer.
     */
    public function test_guests_can_not_answer(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $module = $this->getDataGenerator()->create_module('mootimeter', ['course' => $course->id]);
        $this->setAdminUser();
        $page = $this->getDataGenerator()->get_plugin_generator('mod_mootimeter')->create_page([
            'instance' => $module->id,
            'tool' => 'wordcloud',
        ]);

        $this->setGuestUser();
        $this->expectException(forbidden_exception::class);
        (new \mootimetertool_wordcloud\wordcloud())->submit_answer($page, 'Guest');
    }
}
