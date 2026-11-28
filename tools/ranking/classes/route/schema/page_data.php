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
 * The settings, statements and own ranking of a ranking page.
 *
 * @package    mootimetertool_ranking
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
            'method' => new field(param::ALPHA, 'Whether participants sort or vote.', enum: ['order', 'votes']),
            'source' => new field(param::ALPHA, 'Who writes the statements.', enum: ['teacher', 'participants']),
            'phase' => new field(param::ALPHA, 'Whether participants suggest or rank statements.', enum: ['collect', 'rank']),
            'useCorrectOrder' => new field(param::BOOL, 'Whether the order of the list is the correct order.'),
            'itemsPerUser' => new field(param::INT, 'Suggestions of a participant, 0 for unlimited.'),
            'suggestionsLeft' => new field(param::INT, 'Remaining suggestions of the current user, null for unlimited.'),
            'upvotesPerUser' => new field(param::INT, 'Up votes of a participant, 0 for unlimited.'),
            'downvotesPerUser' => new field(param::INT, 'Down votes of a participant, 0 for unlimited.'),
            'upvotesLeft' => new field(param::INT, 'Remaining up votes of the current user, null for unlimited.'),
            'downvotesLeft' => new field(param::INT, 'Remaining down votes of the current user, null for unlimited.'),
            'showScores' => new field(param::BOOL, 'Whether participants see the scores while voting.'),
            'allowOwnVotes' => new field(param::BOOL, 'Whether participants may vote for their own suggestions.'),
            'items' => new list_of(new item(), 'The statements, see the description of the route for their order.'),
            'ownRanking' => new list_of(new field(param::INT), 'Ids of the statements in the ranking of the current user.'),
        ]);
    }
}
