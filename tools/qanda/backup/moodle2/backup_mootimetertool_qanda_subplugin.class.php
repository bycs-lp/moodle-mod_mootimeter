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
 * Backup of the questions and votes of Q&A pages, only with user data.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class backup_mootimetertool_qanda_subplugin extends backup_subplugin {
    /**
     * Define the questions with their votes below the page.
     *
     * @return backup_subplugin_element
     */
    protected function define_page_subplugin_structure() {
        $subplugin = $this->get_subplugin_element();
        $wrapper = new backup_nested_element($this->get_recommended_name());
        $subplugin->add_child($wrapper);

        if ($this->get_setting_value('userinfo')) {
            $questions = new backup_nested_element('mootimetertool_qanda_questions');
            $question = new backup_nested_element(
                'mootimetertool_qanda_question',
                ['id'],
                ['pageid', 'usermodified', 'text', 'status', 'hidden', 'pinned', 'votes', 'timecreated', 'timemodified']
            );
            $votes = new backup_nested_element('mootimetertool_qanda_votes');
            $vote = new backup_nested_element(
                'mootimetertool_qanda_vote',
                ['id'],
                ['pageid', 'questionid', 'usermodified', 'weight', 'timecreated', 'timemodified']
            );
            $wrapper->add_child($questions);
            $questions->add_child($question);
            $question->add_child($votes);
            $votes->add_child($vote);

            $question->set_source_table('mootimetertool_qanda_questions', ['pageid' => backup::VAR_PARENTID], 'id ASC');
            $vote->set_source_table('mootimetertool_qanda_votes', ['questionid' => backup::VAR_PARENTID]);
            $question->annotate_ids('user', 'usermodified');
            $vote->annotate_ids('user', 'usermodified');
        }
        return $subplugin;
    }
}
