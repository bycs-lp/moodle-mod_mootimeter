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

/**
 * Types of the Q&A wall tool, mirroring mootimetertool_qanda\route\schema.
 *
 * @module     mootimetertool_qanda/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {OverviewRow} from '@moodle/lms/mod_mootimeter/lib/components';

export const COMPONENT = 'mootimetertool_qanda';

export type Order = 'top' | 'new';

export type Question = OverviewRow & {
    text: string;
    votes: number;
    myWeight: number;
    isOwn: boolean;
    answered: boolean;
    hidden: boolean;
    pinned: boolean;
};

export type QandaData = {
    pageId: number;
    votesPerUser: number;
    votesPerQuestion: number;
    questionsPerUser: number;
    maxLength: number;
    allowOwnVotes: boolean;
    // Null for unlimited.
    votesLeft: number | null;
    questionsLeft: number | null;
};

export type QandaResults = {
    available: boolean;
    questions: Question[];
};
