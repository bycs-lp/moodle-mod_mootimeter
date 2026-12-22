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
use mod_mootimeter\route\schema\list_of;

/**
 * The ranking of a participant.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class response extends schema_object implements referenced_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'id' => new field(param::INT, 'Id of the response.'),
            'fullName' => new field(param::TEXT, 'Name of the participant, a placeholder in the anonymous mode.'),
            'itemIds' => new list_of(new field(param::INT), 'Ids of the statements, the first one on the first place.'),
            'votes' => new list_of(new schema_object(content: [
                'itemId' => new field(param::INT, 'Id of the statement.'),
                'value' => new field(param::INT, 'The place when sorting, 1 or -1 when voting.'),
            ]), 'Places or votes by statement.'),
            'correctCount' => new field(param::INT, 'Statements on the correct place, null without correct order.'),
            'createdAt' => new field(param::RAW, 'Time of the submission, null in the anonymous mode.', format: 'date-time'),
            'createdAtText' => new field(param::TEXT, 'The time formatted for the current user, null in the anonymous mode.'),
        ]);
    }
}
