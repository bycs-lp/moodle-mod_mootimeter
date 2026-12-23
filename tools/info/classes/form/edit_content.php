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

use core\context;
use core\url;
use core_form\dynamic_form;
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\not_found_exception;
use mod_mootimeter\local\access;
use mootimetertool_info\info;

/**
 * Modal form editing the content of an info page with the editor of the user, including embedded files.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class edit_content extends dynamic_form {
    /** @var access|null Access to the page, validated once per request. */
    private ?access $access = null;

    /**
     * Get the validated access of a moderator to the info page given by the parameter pageid.
     *
     * @return access
     * @throws not_found_exception if the page does not exist
     */
    protected function get_access(): access {
        if ($this->access === null) {
            $pageid = $this->optional_param('pageid', 0, PARAM_INT);
            $page = (new info())->get_page($pageid) ?? throw new not_found_exception('pagenotfound', 'mod_mootimeter', $pageid);
            $this->access = access::for_tool_page($page, 'info')->require_moderator();
        }
        return $this->access;
    }

    #[\Override]
    protected function get_context_for_dynamic_submission(): context {
        return $this->get_access()->context;
    }

    #[\Override]
    protected function check_access_for_dynamic_submission(): void {
        $this->get_access();
    }

    #[\Override]
    public function set_data_for_dynamic_submission(): void {
        $access = $this->get_access();
        $content = (new info())->get_content($access->get_page());
        $content->contentversion = self::get_version($content);
        $data = file_prepare_standard_editor(
            $content,
            'content',
            info::get_editor_options($access->context),
            $access->context,
            'mod_mootimeter',
            info::FILEAREA,
            $access->get_page()->id
        );
        $this->set_data($data);
    }

    /**
     * Identify the stored content, to notice that somebody else saved while the form was open.
     *
     * @param \stdClass $content
     * @return string
     */
    private static function get_version(\stdClass $content): string {
        return sha1($content->contentformat . $content->content);
    }

    /**
     * Whether the stored content is still the one the form was opened with.
     *
     * @param string $version
     * @return bool
     */
    private function is_current(string $version): bool {
        return $version === self::get_version((new info())->get_content($this->get_access()->get_page()));
    }

    #[\Override]
    public function validation($data, $files): array {
        $errors = parent::validation($data, $files);
        if (!$this->is_current($data['contentversion'] ?? '')) {
            $errors['content_editor'] = get_string('contentchanged', 'mootimetertool_info');
        }
        return $errors;
    }

    #[\Override]
    public function process_dynamic_submission(): array {
        $access = $this->get_access();
        $page = $access->get_page();
        $data = $this->get_data();
        info::with_lock(info::page_lock_key((int) $page->id), function () use ($access, $page, $data): void {
            // Somebody else may have saved since the validation.
            if (!$this->is_current($data->contentversion)) {
                throw new conflict_exception('contentchanged', 'mootimetertool_info');
            }
            $data = file_postupdate_standard_editor(
                $data,
                'content',
                info::get_editor_options($access->context),
                $access->context,
                'mod_mootimeter',
                info::FILEAREA,
                $page->id
            );
            (new info())->save_content($page, $data->content, (int) $data->contentformat);
        });
        return ['pageId' => (int) $page->id];
    }

    #[\Override]
    protected function get_page_url_for_dynamic_submission(): url {
        $access = $this->get_access();
        return new url('/mod/mootimeter/view.php', ['id' => $access->cm->id, 'pageid' => $access->get_page()->id]);
    }

    #[\Override]
    protected function definition(): void {
        $mform = $this->_form;

        $mform->addElement('hidden', 'pageid');
        $mform->setType('pageid', PARAM_INT);
        $mform->addElement('hidden', 'contentversion');
        $mform->setType('contentversion', PARAM_ALPHANUM);

        $mform->addElement(
            'editor',
            'content_editor',
            get_string('content', 'mootimetertool_info'),
            null,
            info::get_editor_options($this->get_access()->context)
        );
        $mform->setType('content_editor', PARAM_RAW);
    }
}
