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

namespace mootimetertool_scale\route\schema;

use core\param;
use core\router\schema\objects\schema_object;
use core\router\schema\referenced_object;
use mod_mootimeter\route\schema\field;
use mod_mootimeter\route\schema\list_of;

/**
 * The settings, statements and own ratings of a scale page.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class page_data extends schema_object implements referenced_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'pageId' => new field(param::INT, 'Id of the page.'),
            'min' => new field(param::INT, 'Minimum of the scale.'),
            'max' => new field(param::INT, 'Maximum of the scale.'),
            'labelMin' => new field(param::TEXT, 'Label of the minimum as stored.'),
            'labelMid' => new field(param::TEXT, 'Label of the middle as stored, may be empty.'),
            'labelMax' => new field(param::TEXT, 'Label of the maximum as stored.'),
            'labelMinHtml' => new field(param::RAW, 'Label of the minimum formatted with format_string().'),
            'labelMidHtml' => new field(param::RAW, 'Label of the middle formatted with format_string().'),
            'labelMaxHtml' => new field(param::RAW, 'Label of the maximum formatted with format_string().'),
            'requireAll' => new field(param::BOOL, 'Whether participants must rate all statements.'),
            'statements' => new list_of(new statement(), 'The statements in their order.'),
            'ownValues' => new list_of(new rating(), 'The ratings of the current user.'),
        ]);
    }
}
