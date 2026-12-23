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
 * Types of the ranking tool, mirroring mootimetertool_ranking\route\schema.
 *
 * @module     mootimetertool_ranking/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {OverviewRow} from '@moodle/lms/mod_mootimeter/lib/components';

export const COMPONENT = 'mootimetertool_ranking';

// Mirrors mootimetertool_ranking\ranking::MAX_LENGTH.
export const MAX_LENGTH = 255;

export type Item = {
    id: number;
    // The stored text for moderators, plain text for participants.
    text: string;
    textHtml: string;
    suggested: boolean;
    isOwn: boolean;
    // Vote of the current user: 1, -1 or 0.
    myVote: number;
    // Null when sorting or if the scores are hidden.
    score: number | null;
};

export type RankingData = {
    pageId: number;
    method: 'order' | 'votes';
    source: 'teacher' | 'participants';
    phase: 'collect' | 'rank';
    useCorrectOrder: boolean;
    itemsPerUser: number;
    // Null for unlimited.
    suggestionsLeft: number | null;
    upvotesPerUser: number;
    downvotesPerUser: number;
    // Null for unlimited.
    upvotesLeft: number | null;
    downvotesLeft: number | null;
    showScores: boolean;
    allowOwnVotes: boolean;
    items: Item[];
    ownRanking: number[];
};

export type Response = OverviewRow & {
    itemIds: number[];
    votes: {itemId: number; value: number}[];
    correctCount: number | null;
};

export type ResultItem = {
    id: number;
    text: string;
    textHtml: string;
    averagePosition: number | null;
    count: number;
    correctPosition: number | null;
    correctCount: number | null;
    // Null when sorting.
    up: number | null;
    down: number | null;
    score: number | null;
};

export type RankingResults = {
    available: boolean;
    useCorrectOrder: boolean;
    items: ResultItem[];
    responses: number;
    fullyCorrect: number | null;
};

/**
 * Move an entry of a list to another position.
 *
 * @param {T[]} list
 * @param {number} from
 * @param {number} to
 * @returns {T[]} a new list
 */
export function move<T>(list: T[], from: number, to: number): T[] {
    const moved = [...list];
    const [entry] = moved.splice(from, 1);
    moved.splice(to, 0, entry);
    return moved;
}

/**
 * Fill the placeholder of a language string.
 *
 * @param {string} template
 * @param {number|string} value
 * @returns {string}
 */
export const fill = (template: string, value: number | string): string => template.replace('{$a}', String(value));
