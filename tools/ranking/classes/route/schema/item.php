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

namespace mootimetertool_ranking\route\schema;

use core\param;
use core\router\schema\objects\schema_object;
use core\router\schema\referenced_object;
use mod_mootimeter\route\schema\field;

/**
 * A statement of a ranking page.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class item extends schema_object implements referenced_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'id' => new field(param::INT, 'Id of the statement.'),
            'text' => new field(param::TEXT, 'The statement as plain text, for moderators as it is stored.'),
            'textHtml' => new field(param::RAW, 'The statement formatted with format_string().'),
            'suggested' => new field(param::BOOL, 'Whether a participant suggested the statement.'),
            'isOwn' => new field(param::BOOL, 'Whether the current user suggested the statement.'),
            'myVote' => new field(param::INT, 'Vote of the current user: 1, -1 or 0.'),
            'score' => new field(param::INT, 'Up minus down votes, null when not voting or if the scores are hidden.'),
        ]);
    }
}
