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
 * Restore of the content of info pages.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_mootimetertool_info_subplugin extends restore_subplugin {
    /**
     * Get the paths of the content of info pages.
     *
     * @return restore_path_element[]
     */
    protected function define_page_subplugin_structure() {
        return [new restore_path_element('info_content', $this->get_pathfor('/mootimetertool_info_content'))];
    }

    /**
     * Restore the content of an info page.
     *
     * @param array $data
     */
    public function process_info_content($data): void {
        global $DB;

        $data = (object) $data;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        $oldid = $data->id;
        // The mapping is needed to adjust the links in the content.
        $this->set_mapping('info_content', $oldid, $DB->insert_record('mootimetertool_info_contents', $data));
    }
}
