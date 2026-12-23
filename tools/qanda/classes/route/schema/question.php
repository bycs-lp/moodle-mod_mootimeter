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

namespace mootimetertool_qanda\route\schema;

use core\param;
use core\router\schema\objects\schema_object;
use core\router\schema\referenced_object;
use mod_mootimeter\route\schema\field;

/**
 * A question of a Q&A page.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class question extends schema_object implements referenced_object {
    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(content: [
            'id' => new field(param::INT, 'Id of the question.'),
            'text' => new field(param::TEXT, 'The question as plain text.'),
            'votes' => new field(param::INT, 'Number of votes of all participants.'),
            'myWeight' => new field(param::INT, 'Number of votes of the current user.'),
            'isOwn' => new field(param::BOOL, 'Whether the current user asked the question.'),
            'answered' => new field(param::BOOL, 'Whether the question has been answered.'),
            'hidden' => new field(param::BOOL, 'Whether the question is hidden from participants.'),
            'pinned' => new field(param::BOOL, 'Whether the question is shown first.'),
            'fullName' => new field(param::TEXT, 'Name of the author, a placeholder in the anonymous mode.'),
            'createdAt' => new field(param::RAW, 'Time the question was asked, null in the anonymous mode.', format: 'date-time'),
            'createdAtText' => new field(param::TEXT, 'The time formatted for the current user, null in the anonymous mode.'),
        ]);
    }
}
