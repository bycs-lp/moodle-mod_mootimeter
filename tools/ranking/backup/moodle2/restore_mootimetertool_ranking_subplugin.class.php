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
 * Restore of the statements and rankings of ranking pages.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_mootimetertool_ranking_subplugin extends restore_subplugin {
    /**
     * Get the paths of the statements and rankings.
     *
     * @return restore_path_element[]
     */
    protected function define_page_subplugin_structure() {
        $item = '/mootimetertool_ranking_items/mootimetertool_ranking_item';
        $paths = [new restore_path_element('ranking_item', $this->get_pathfor($item))];
        if ($this->get_setting_value('userinfo')) {
            $paths[] = new restore_path_element(
                'ranking_answer',
                $this->get_pathfor($item . '/mootimetertool_ranking_answers/mootimetertool_ranking_answer')
            );
        }
        return $paths;
    }

    /**
     * Restore a statement. Statements of the moderators belong to the restoring user if the author is not restored.
     *
     * @param array $data
     */
    public function process_ranking_item($data): void {
        global $DB, $USER;

        $data = (object) $data;
        if (!empty($data->suggested) && !$this->get_setting_value('userinfo')) {
            // The suggestions of the participants are user data, the backup may contain them nevertheless.
            return;
        }
        $oldid = $data->id;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        $data->usermodified = $this->get_mappingid('user', $data->usermodified) ?: (empty($data->suggested) ? $USER->id : 0);
        // The mapping must use the name of the path element, get_new_parentid() looks the parent up by it.
        $newid = $DB->insert_record('mootimetertool_ranking_items', $data);
        $this->set_mapping('ranking_item', $oldid, $newid);
    }

    /**
     * Restore a ranking position.
     *
     * @param array $data
     */
    public function process_ranking_answer($data): void {
        global $DB;

        $data = (object) $data;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        $data->itemid = $this->get_new_parentid('ranking_item');
        $data->usermodified = $this->get_mappingid('user', $data->usermodified);
        if ($data->usermodified) {
            $DB->insert_record('mootimetertool_ranking_answers', $data);
        }
    }
}
