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
 * The ranking of the group.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class results extends schema_object implements referenced_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'available' => new field(param::BOOL, 'Whether the current user may see the results.'),
            'useCorrectOrder' => new field(param::BOOL, 'Whether the order of the list is the correct order.'),
            'items' => new list_of(new schema_object(content: [
                'id' => new field(param::INT, 'Id of the statement.'),
                'text' => new field(param::TEXT, 'The statement as plain text.'),
                'textHtml' => new field(param::RAW, 'The statement formatted with format_string().'),
                'averagePosition' => new field(param::FLOAT, 'Average place, null without rankings.'),
                'count' => new field(param::INT, 'Number of rankings.'),
                'correctPosition' => new field(param::INT, 'Correct place, null without correct order.'),
                'correctCount' => new field(param::INT, 'Rankings with the statement on the correct place.'),
                'up' => new field(param::INT, 'Up votes, null when sorting.'),
                'down' => new field(param::INT, 'Down votes, null when sorting.'),
                'score' => new field(param::INT, 'Up minus down votes, null when sorting.'),
            ]), 'The statements ordered by the average place or the score, empty if the results are not available.'),
            'responses' => new field(param::INT, 'Number of rankings.'),
            'fullyCorrect' => new field(param::INT, 'Rankings in exactly the correct order, null without correct order.'),
        ]);
    }
}
