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
 * The settings of a Q&A page and the remaining votes and questions of the current user.
 *
 * @package    mootimetertool_qanda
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
            'votesPerUser' => new field(param::INT, 'Votes of a participant on the page, 0 for unlimited.'),
            'votesPerQuestion' => new field(param::INT, 'Votes of a participant for one question.'),
            'questionsPerUser' => new field(param::INT, 'Questions of a participant, 0 for unlimited.'),
            'maxLength' => new field(param::INT, 'Maximum length of a question.'),
            'allowOwnVotes' => new field(param::BOOL, 'Whether participants may vote for their own questions.'),
            'votesLeft' => new field(param::INT, 'Remaining votes of the current user, null for unlimited.'),
            'questionsLeft' => new field(param::INT, 'Remaining questions of the current user, null for unlimited.'),
        ]);
    }
}
