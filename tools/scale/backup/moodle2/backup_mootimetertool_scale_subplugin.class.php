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
 * Backup of the statements and ratings of scale pages.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class backup_mootimetertool_scale_subplugin extends backup_subplugin {
    /**
     * Define the statements and, with user data, the ratings below the page.
     *
     * @return backup_subplugin_element
     */
    protected function define_page_subplugin_structure() {
        $subplugin = $this->get_subplugin_element();
        $wrapper = new backup_nested_element($this->get_recommended_name());
        $subplugin->add_child($wrapper);

        $statements = new backup_nested_element('mootimetertool_scale_statements');
        $statement = new backup_nested_element(
            'mootimetertool_scale_statement',
            ['id'],
            ['pageid', 'sortorder', 'text', 'timecreated', 'timemodified']
        );
        $wrapper->add_child($statements);
        $statements->add_child($statement);
        $statement->set_source_table('mootimetertool_scale_statements', ['pageid' => backup::VAR_PARENTID], 'sortorder ASC');

        if ($this->get_setting_value('userinfo')) {
            $answers = new backup_nested_element('mootimetertool_scale_answers');
            $answer = new backup_nested_element(
                'mootimetertool_scale_answer',
                ['id'],
                ['pageid', 'usermodified', 'value', 'timecreated', 'timemodified']
            );
            $statement->add_child($answers);
            $answers->add_child($answer);
            $answer->set_source_table('mootimetertool_scale_answers', ['statementid' => backup::VAR_PARENTID]);
            $answer->annotate_ids('user', 'usermodified');
        }
        return $subplugin;
    }
}
