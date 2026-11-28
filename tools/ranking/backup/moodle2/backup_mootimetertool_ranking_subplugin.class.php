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
 * Backup of the statements and rankings of ranking pages.
 *
 * Without user data only the statements of the moderators are included.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class backup_mootimetertool_ranking_subplugin extends backup_subplugin {
    /**
     * Define the statements and, with user data, the suggestions and rankings below the page.
     *
     * @return backup_subplugin_element
     */
    protected function define_page_subplugin_structure() {
        $subplugin = $this->get_subplugin_element();
        $wrapper = new backup_nested_element($this->get_recommended_name());
        $subplugin->add_child($wrapper);
        $userinfo = $this->get_setting_value('userinfo');

        $items = new backup_nested_element('mootimetertool_ranking_items');
        $item = new backup_nested_element(
            'mootimetertool_ranking_item',
            ['id'],
            ['pageid', 'usermodified', 'suggested', 'text', 'sortorder', 'timecreated', 'timemodified']
        );
        $wrapper->add_child($items);
        $items->add_child($item);
        $item->set_source_sql(
            "SELECT * FROM {mootimetertool_ranking_items} WHERE pageid = ? " . ($userinfo ? '' : 'AND suggested = 0 ')
                . "ORDER BY sortorder, id",
            [backup::VAR_PARENTID]
        );
        $item->annotate_ids('user', 'usermodified');

        if ($userinfo) {
            $answers = new backup_nested_element('mootimetertool_ranking_answers');
            $answer = new backup_nested_element(
                'mootimetertool_ranking_answer',
                ['id'],
                ['pageid', 'usermodified', 'value', 'timecreated', 'timemodified']
            );
            $item->add_child($answers);
            $answers->add_child($answer);
            $answer->set_source_table('mootimetertool_ranking_answers', ['itemid' => backup::VAR_PARENTID]);
            $answer->annotate_ids('user', 'usermodified');
        }
        return $subplugin;
    }
}
