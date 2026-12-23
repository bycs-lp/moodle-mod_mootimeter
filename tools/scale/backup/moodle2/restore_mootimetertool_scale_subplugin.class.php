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
 * Restore of the statements and ratings of scale pages.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_mootimetertool_scale_subplugin extends restore_subplugin {
    /**
     * Get the paths of the statements and ratings.
     *
     * @return restore_path_element[]
     */
    protected function define_page_subplugin_structure() {
        $paths = [new restore_path_element(
            'scale_statement',
            $this->get_pathfor('/mootimetertool_scale_statements/mootimetertool_scale_statement')
        )];
        if ($this->get_setting_value('userinfo')) {
            $paths[] = new restore_path_element(
                'scale_answer',
                $this->get_pathfor('/mootimetertool_scale_statements/mootimetertool_scale_statement/'
                    . 'mootimetertool_scale_answers/mootimetertool_scale_answer')
            );
        }
        return $paths;
    }

    /**
     * Restore a statement.
     *
     * @param array $data
     */
    public function process_scale_statement($data): void {
        global $DB;

        $data = (object) $data;
        $oldid = $data->id;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        // The mapping must use the name of the path element, get_new_parentid() looks the parent up by it.
        $newid = $DB->insert_record('mootimetertool_scale_statements', $data);
        $this->set_mapping('scale_statement', $oldid, $newid);
    }

    /**
     * Restore a rating.
     *
     * @param array $data
     */
    public function process_scale_answer($data): void {
        global $DB;

        $data = (object) $data;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        $data->statementid = $this->get_new_parentid('scale_statement');
        $data->usermodified = $this->get_mappingid('user', $data->usermodified);
        if ($data->usermodified) {
            $DB->insert_record('mootimetertool_scale_answers', $data);
        }
    }
}
