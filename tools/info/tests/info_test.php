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

namespace mootimetertool_info;

use mod_mootimeter\helper;
use mod_mootimeter\local\completion_calculator;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests that mod_mootimeter handles pages without answers and the files of tools.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(info::class)]
#[CoversClass(helper::class)]
#[CoversClass(completion_calculator::class)]
final class info_test extends \advanced_testcase {
    /**
     * Create an activity with an info page.
     *
     * @return array the course, the module and the page
     */
    private function setup_page(): array {
        $generator = $this->getDataGenerator();
        $course = $generator->create_course();
        $module = $generator->create_module('mootimeter', ['course' => $course->id]);
        $page = $generator->get_plugin_generator('mod_mootimeter')->create_page(['instance' => $module->id, 'tool' => 'info']);
        return [$course, $module, $page];
    }

    /**
     * Store a file in the content of a page.
     *
     * @param \stdClass $module
     * @param \stdClass $page
     */
    private function create_content_file(\stdClass $module, \stdClass $page): void {
        get_file_storage()->create_file_from_string([
            'contextid' => \core\context\module::instance($module->cmid)->id,
            'component' => 'mod_mootimeter',
            'filearea' => info::FILEAREA,
            'itemid' => $page->id,
            'filepath' => '/',
            'filename' => 'slide.png',
        ], 'image');
    }

    /**
     * Info pages have no answers, deleting the answers does nothing.
     */
    public function test_no_answers(): void {
        $this->resetAfterTest();
        [, , $page] = $this->setup_page();
        $helper = new helper();

        $this->assertFalse($helper->has_answers($page));
        $this->assertSame([], $helper->get_answering_userids($page));
        $helper->delete_all_answers($page);
        $this->assertSame([], (new info())->get_answered_pageids([(int) $page->id], 2));
    }

    /**
     * Info pages do not count for the completion.
     */
    public function test_completion(): void {
        $this->resetAfterTest();
        [$course, $module, $page] = $this->setup_page();
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');

        $this->assertFalse((new completion_calculator())->calculate((int) $module->id, (int) $student->id)['answeredall']);

        $wordcloudpage = $this->getDataGenerator()->get_plugin_generator('mod_mootimeter')->create_page([
            'instance' => $module->id,
            'tool' => 'wordcloud',
        ]);
        $this->setUser($student);
        (new \mootimetertool_wordcloud\wordcloud())->submit_answer($wordcloudpage, 'Answer');

        $progress = (new completion_calculator())->calculate((int) $module->id, (int) $student->id);
        $this->assertSame(1, $progress['answered']);
        $this->assertTrue($progress['answeredall']);
    }

    /**
     * The content and the files are deleted with the page.
     */
    public function test_delete_page(): void {
        global $DB;
        $this->resetAfterTest();
        [, $module, $page] = $this->setup_page();
        (new info())->save_content($page, '<p>Text</p>', FORMAT_HTML);
        $this->create_content_file($module, $page);
        $contextid = \core\context\module::instance($module->cmid)->id;

        (new helper())->delete_page($page);

        $this->assertFalse($DB->record_exists('mootimetertool_info_contents', ['pageid' => $page->id]));
        $this->assertTrue(get_file_storage()->is_area_empty($contextid, 'mod_mootimeter', info::FILEAREA, $page->id));
    }

    /**
     * The file areas of the tools belong to mod_mootimeter.
     */
    public function test_file_areas(): void {
        global $CFG;
        require_once($CFG->dirroot . '/mod/mootimeter/lib.php');

        $this->assertArrayHasKey(info::FILEAREA, mootimeter_get_file_areas(null, null, null));
    }

    /**
     * Backup and restore keep the content and its files.
     */
    public function test_backup_restore(): void {
        global $CFG, $DB, $USER;
        require_once($CFG->dirroot . '/backup/util/includes/backup_includes.php');
        require_once($CFG->dirroot . '/backup/util/includes/restore_includes.php');
        $this->resetAfterTest();
        $this->setAdminUser();
        [$course, $module, $page] = $this->setup_page();
        (new info())->save_content($page, '<p><img src="@@PLUGINFILE@@/slide.png" alt="x"></p>', FORMAT_HTML);
        $this->create_content_file($module, $page);

        $bc = new \backup_controller(
            \backup::TYPE_1ACTIVITY,
            $module->cmid,
            \backup::FORMAT_MOODLE,
            \backup::INTERACTIVE_NO,
            \backup::MODE_IMPORT,
            $USER->id
        );
        $backupid = $bc->get_backupid();
        $bc->execute_plan();
        $bc->destroy();

        $rc = new \restore_controller(
            $backupid,
            $course->id,
            \backup::INTERACTIVE_NO,
            \backup::MODE_IMPORT,
            $USER->id,
            \backup::TARGET_CURRENT_ADDING
        );
        $rc->execute_precheck();
        $rc->execute_plan();
        $rc->destroy();

        $newmodule = $DB->get_record_select(
            'mootimeter',
            'course = :course AND id <> :id',
            ['course' => $course->id, 'id' => $module->id],
            '*',
            MUST_EXIST
        );
        $newpage = $DB->get_record('mootimeter_pages', ['instance' => $newmodule->id], '*', MUST_EXIST);
        $newcm = get_coursemodule_from_instance('mootimeter', $newmodule->id);
        $this->assertSame((new info())->get_content($page)->content, (new info())->get_content($newpage)->content);
        $this->assertTrue(get_file_storage()->file_exists(
            \core\context\module::instance($newcm->id)->id,
            'mod_mootimeter',
            info::FILEAREA,
            $newpage->id,
            '/',
            'slide.png'
        ));
    }
}
