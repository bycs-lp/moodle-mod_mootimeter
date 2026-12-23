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
 * Types of the wordcloud tool, mirroring mootimetertool_wordcloud\route\schema.
 *
 * @module     mootimetertool_wordcloud/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const COMPONENT = 'mootimetertool_wordcloud';

// Mirrors mootimetertool_wordcloud\wordcloud::MAX_ANSWER_LENGTH.
export const MAX_LENGTH = 255;

export type Answer = {
    id: number;
    text: string;
    fullName: string;
    createdAt: string | null;
    createdAtText: string | null;
};

export type WordcloudData = {
    pageId: number;
    ownAnswers: Answer[];
    maxAnswers: number;
    allowDuplicateAnswers: boolean;
};

export type Word = {
    text: string;
    count: number;
};

export type WordcloudResults = {
    available: boolean;
    words: Word[];
};
