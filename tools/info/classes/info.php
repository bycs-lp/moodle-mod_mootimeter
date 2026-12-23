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

use core\context\module as context_module;
use core\exception\coding_exception;
use mod_mootimeter\local\access;

/**
 * Info pages show formatted content between interactive pages, participants do not answer.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class info extends \mod_mootimeter\toolhelper {
    /** @var string File area of the embedded files, owned by mod_mootimeter with the page id as item id. */
    const FILEAREA = 'infocontent';

    #[\Override]
    public function supports_answers(): bool {
        return false;
    }

    #[\Override]
    public function get_answer_column(): string {
        throw new coding_exception('Info pages have no answers.');
    }

    #[\Override]
    public function get_answer_table(): string {
        throw new coding_exception('Info pages have no answers.');
    }

    #[\Override]
    public function get_react_components(): array {
        return ['results' => '', 'overview' => ''] + parent::get_react_components();
    }

    #[\Override]
    public function get_file_areas(): array {
        return [self::FILEAREA];
    }

    #[\Override]
    public function hook_after_new_page_created(\stdClass $page): void {
    }

    #[\Override]
    public function delete_page_tool(\stdClass $page): void {
        global $DB;
        $DB->delete_records('mootimetertool_info_contents', ['pageid' => $page->id]);
    }

    #[\Override]
    public function get_restore_decode_contents(): array {
        return [['mootimetertool_info_contents', ['content'], 'info_content']];
    }

    /**
     * Get the options of the editor of the content.
     *
     * @param context_module $context
     * @return array
     */
    public static function get_editor_options(context_module $context): array {
        return [
            'maxfiles' => EDITOR_UNLIMITED_FILES,
            'maxbytes' => get_course($context->get_course_context()->instanceid)->maxbytes,
            'context' => $context,
            'subdirs' => true,
            'trusttext' => false,
        ];
    }

    /**
     * Get the stored content of a page.
     *
     * @param \stdClass $page
     * @return \stdClass record with content and contentformat, an empty content if nothing is stored yet
     */
    public function get_content(\stdClass $page): \stdClass {
        global $DB;

        // A new page has no content until a moderator saves it.
        return $DB->get_record('mootimetertool_info_contents', ['pageid' => $page->id])
            ?: (object) ['pageid' => $page->id, 'content' => '', 'contentformat' => FORMAT_HTML];
    }

    /**
     * Store the content of a page. The embedded files are already stored in the file area.
     *
     * @param \stdClass $page
     * @param string $content with @@PLUGINFILE@@ links to the embedded files
     * @param int $format
     */
    public function save_content(\stdClass $page, string $content, int $format): void {
        global $DB;

        $record = $this->get_content($page);
        $record->content = $content;
        $record->contentformat = $format;
        $record->timemodified = self::now();
        if (isset($record->id)) {
            $DB->update_record('mootimetertool_info_contents', $record);
        } else {
            $DB->insert_record('mootimetertool_info_contents', $record);
        }
        $this->notify_data_changed((int) $page->id, self::CHANGE_SETTINGS);
    }

    /**
     * Export the formatted content of a page.
     *
     * @param access $access access to the page
     * @return array
     */
    public function export_page_data(access $access): array {
        $page = $access->get_page();
        $record = $this->get_content($page);
        $content = file_rewrite_pluginfile_urls(
            $record->content,
            'pluginfile.php',
            $access->context->id,
            'mod_mootimeter',
            self::FILEAREA,
            $page->id
        );
        return [
            'pageId' => (int) $page->id,
            'hasContent' => trim($record->content) !== '',
            'contentHtml' => format_text($content, (int) $record->contentformat, ['context' => $access->context]),
        ];
    }
}
