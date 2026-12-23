<?php
// This file is part of Moodle - https://moodle.org/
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
// along with Moodle.  If not, see <https://www.gnu.org/licenses/>.

/**
 * Upgrade steps for mod_mootimeter.
 *
 * @package     mod_mootimeter
 * @copyright   2025 ISB Bayern
 * @author      Thomas Schönlein
 * @license     https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Execute mod_mootimeter upgrade steps.
 *
 * @param int $oldversion The version we are upgrading from.
 * @return bool
 */
function xmldb_mootimeter_upgrade(int $oldversion): bool {
    global $DB;
    $dbman = $DB->get_manager();

    if ($oldversion < 2025110900) {
        // Add missing foreign key to mootimeter_tool_settings.pageid.
        $table = new xmldb_table('mootimeter_tool_settings');
        $key = new xmldb_key('pageid', XMLDB_KEY_FOREIGN, ['pageid'], 'mootimeter_pages', ['id']);
        $dbman->add_key($table, $key);

        upgrade_mod_savepoint(true, 2025110900, 'mootimeter');
    }

    if ($oldversion < 2026122201) {
        // Add the fields of the custom completion rules.
        $table = new xmldb_table('mootimeter');
        $fields = [
            ['completionanswerpages', '10', 'introformat'],
            ['completionanswerall', '1', 'completionanswerpages'],
            ['completioncorrectpages', '10', 'completionanswerall'],
        ];
        foreach ($fields as $index => [$name, $length, $previous]) {
            $fields[$index] = new xmldb_field($name, XMLDB_TYPE_INTEGER, $length, null, XMLDB_NOTNULL, null, '0', $previous);
        }
        foreach ($fields as $field) {
            if (!$dbman->field_exists($table, $field)) {
                $dbman->add_field($table, $field);
            }
        }

        // The pages are always loaded per activity in their sort order, the single column indexes served no query.
        $table = new xmldb_table('mootimeter_pages');
        $indexes = [
            new xmldb_index('tool', XMLDB_INDEX_NOTUNIQUE, ['tool']),
            new xmldb_index('visible_sortorder', XMLDB_INDEX_NOTUNIQUE, ['visible', 'sortorder']),
        ];
        foreach ($indexes as $index) {
            if ($dbman->index_exists($table, $index)) {
                $dbman->drop_index($table, $index);
            }
        }
        $index = new xmldb_index('instance_sortorder', XMLDB_INDEX_NOTUNIQUE, ['instance', 'sortorder']);
        if (!$dbman->index_exists($table, $index)) {
            $dbman->add_index($table, $index);
        }

        // The page title has never been used, the page list shows the question.
        $field = new xmldb_field('title');
        if ($dbman->field_exists($table, $field)) {
            $dbman->drop_field($table, $field);
        }

        upgrade_mod_savepoint(true, 2026122201, 'mootimeter');
    }
    return true;
}
