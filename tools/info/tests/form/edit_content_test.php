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

namespace mootimetertool_info\form;

use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\forbidden_exception;
use mootimetertool_info\info;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the modal form editing the content of info pages.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(edit_content::class)]
final class edit_content_test extends \advanced_testcase {
    /**
     * Create a course with an info page.
     *
     * @return array the page, the context, a teacher and a student
     */
    private function setup_page(): array {
        $generator = $this->getDataGenerator();
        $course = $generator->create_course();
        $module = $generator->create_module('mootimeter', ['course' => $course->id]);
        $page = $generator->get_plugin_generator('mod_mootimeter')->create_page(['instance' => $module->id, 'tool' => 'info']);
        return [
            $page,
            \core\context\module::instance($module->cmid),
            $generator->create_and_enrol($course, 'editingteacher'),
            $generator->create_and_enrol($course, 'student'),
        ];
    }

    /**
     * Create the form with submitted data.
     *
     * @param \stdClass $page
     * @param array $editor value of the editor
     * @param string|null $before the content the user saw when opening the form, null for the stored one
     * @return edit_content
     */
    private function submit(\stdClass $page, array $editor, ?string $before = null): edit_content {
        global $PAGE;

        // Each request starts with a fresh page, the enrolment may have set up the theme already.
        $PAGE = new \moodle_page();
        $form = new edit_content(null, null, 'post', '', null, true, edit_content::mock_ajax_submit([
            'pageid' => $page->id,
            'contentversion' => sha1(FORMAT_HTML . ($before ?? (new info())->get_content($page)->content)),
            'content_editor' => $editor,
        ]), true);
        $form->set_data_for_dynamic_submission();
        return $form;
    }

    /**
     * Moderators save the content with embedded files.
     */
    public function test_submit(): void {
        global $USER;
        $this->resetAfterTest();
        [$page, $context, $teacher] = $this->setup_page();
        $this->setUser($teacher);

        $draftitemid = file_get_unused_draft_itemid();
        get_file_storage()->create_file_from_string([
            'contextid' => \core\context\user::instance($USER->id)->id,
            'component' => 'user',
            'filearea' => 'draft',
            'itemid' => $draftitemid,
            'filepath' => '/',
            'filename' => 'slide.png',
        ], 'image');
        $draftfile = \core\url::make_draftfile_url($draftitemid, '/', 'slide.png')->out(false);

        $form = $this->submit($page, [
            'text' => '<p>Slide <img src="' . $draftfile . '" alt="x"></p>',
            'format' => FORMAT_HTML,
            'itemid' => $draftitemid,
        ]);
        $this->assertTrue($form->is_validated());
        $this->assertSame(['pageId' => (int) $page->id], $form->process_dynamic_submission());

        $content = (new info())->get_content($page);
        $this->assertSame('<p>Slide <img src="@@PLUGINFILE@@/slide.png" alt="x"></p>', $content->content);
        $this->assertTrue(get_file_storage()->file_exists(
            $context->id,
            'mod_mootimeter',
            info::FILEAREA,
            $page->id,
            '/',
            'slide.png'
        ));
    }

    /**
     * The content another moderator saved while the form was open is not overwritten.
     */
    public function test_submit_after_concurrent_change(): void {
        $this->resetAfterTest();
        [$page, , $teacher] = $this->setup_page();
        $this->setUser($teacher);
        (new info())->save_content($page, '<p>Of the colleague</p>', FORMAT_HTML);

        $editor = ['text' => '<p>Mine</p>', 'format' => FORMAT_HTML, 'itemid' => file_get_unused_draft_itemid()];
        $this->assertFalse($this->submit($page, $editor, '')->is_validated());
        $form = $this->submit($page, $editor);
        $this->assertTrue($form->is_validated());

        // Saved between the validation and the processing.
        (new info())->save_content($page, '<p>Of the colleague again</p>', FORMAT_HTML);
        try {
            $form->process_dynamic_submission();
            $this->fail('The content of the colleague must not be overwritten.');
        } catch (conflict_exception) {
            $this->assertSame('<p>Of the colleague again</p>', (new info())->get_content($page)->content);
        }
    }

    /**
     * Participants can not edit the content.
     */
    public function test_submit_as_participant(): void {
        $this->resetAfterTest();
        [$page, , , $student] = $this->setup_page();
        $this->setUser($student);

        $this->expectException(forbidden_exception::class);
        $this->submit($page, ['text' => 'Changed', 'format' => FORMAT_HTML, 'itemid' => 0]);
    }
}
