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
 * Restore of the questions and votes of Q&A pages.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_mootimetertool_qanda_subplugin extends restore_subplugin {
    /**
     * Get the paths of the questions and votes.
     *
     * @return restore_path_element[]
     */
    protected function define_page_subplugin_structure() {
        if (!$this->get_setting_value('userinfo')) {
            return [];
        }
        $question = '/mootimetertool_qanda_questions/mootimetertool_qanda_question';
        $vote = $question . '/mootimetertool_qanda_votes/mootimetertool_qanda_vote';
        return [
            new restore_path_element('qanda_question', $this->get_pathfor($question)),
            new restore_path_element('qanda_vote', $this->get_pathfor($vote)),
        ];
    }

    /**
     * Restore a question. Questions of users who are not restored are skipped with their votes.
     *
     * @param array $data
     */
    public function process_qanda_question($data): void {
        global $DB;

        $data = (object) $data;
        $oldid = $data->id;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        $data->usermodified = $this->get_mappingid('user', $data->usermodified);
        if ($data->usermodified) {
            $newid = $DB->insert_record('mootimetertool_qanda_questions', $data);
            $this->set_mapping('mootimetertool_qanda_question', $oldid, $newid);
        }
    }

    /**
     * Restore a vote.
     *
     * @param array $data
     */
    public function process_qanda_vote($data): void {
        global $DB;

        $data = (object) $data;
        $data->pageid = $this->get_mappingid('mootimeter_page_id', $data->pageid);
        // Votes for skipped questions have no mapping and are skipped as well.
        $data->questionid = $this->get_mappingid('mootimetertool_qanda_question', $data->questionid);
        $data->usermodified = $this->get_mappingid('user', $data->usermodified);
        if ($data->questionid && $data->usermodified) {
            $DB->insert_record('mootimetertool_qanda_votes', $data);
        }
    }
}
