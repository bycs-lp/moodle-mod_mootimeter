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

namespace mod_mootimeter\route\parameters;

use core\param;
use core\router\schema\parameters\header_object;
use core\router\schema\referenced_object;

/**
 * The revision of the page the client changes, as received in the header ETag.
 *
 * Without the header the change is stored unconditionally.
 *
 * @package    mod_mootimeter
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class header_if_match extends header_object implements referenced_object {
    /** @var string Name of the header. */
    const NAME = 'If-Match';

    /**
     * Constructor.
     */
    public function __construct() {
        parent::__construct(
            name: self::NAME,
            type: param::RAW,
            description: 'ETag of the page as loaded by the client. If the page has been changed meanwhile, the request '
                . 'is rejected with status 412 instead of overwriting the other change.',
            required: false,
        );
    }
}
