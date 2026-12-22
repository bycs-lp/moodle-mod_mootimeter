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

namespace mod_mootimeter\route\response;

/**
 * RFC 9457 problem response with HTTP status 412.
 *
 * @package    mod_mootimeter
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class precondition_failed_response extends problem_response {
    #[\Override]
    public static function get_exception_status_code(): int {
        return 412;
    }

    #[\Override]
    protected static function get_response_description(): string {
        return 'The resource has been changed since the client loaded it, see the header If-Match.';
    }
}
