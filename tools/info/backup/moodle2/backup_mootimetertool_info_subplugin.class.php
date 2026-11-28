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

/**
 * Backup of the content of info pages. The embedded files are included by mod_mootimeter.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class backup_mootimetertool_info_subplugin extends backup_subplugin {
    /**
     * Define the content of an info page below the page.
     *
     * @return backup_subplugin_element
     */
    protected function define_page_subplugin_structure() {
        $subplugin = $this->get_subplugin_element();
        $wrapper = new backup_nested_element($this->get_recommended_name());
        $subplugin->add_child($wrapper);

        $content = new backup_nested_element(
            'mootimetertool_info_content',
            ['id'],
            ['pageid', 'content', 'contentformat', 'timemodified']
        );
        $wrapper->add_child($content);
        $content->set_source_table('mootimetertool_info_contents', ['pageid' => backup::VAR_PARENTID]);

        return $subplugin;
    }
}
