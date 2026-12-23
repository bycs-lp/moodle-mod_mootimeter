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
 * Types of the scale tool, mirroring mootimetertool_scale\route\schema.
 *
 * @module     mootimetertool_scale/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {OverviewRow} from '@moodle/lms/mod_mootimeter/lib/components';

export const COMPONENT = 'mootimetertool_scale';

// Mirrors mootimetertool_scale\scale::MAX_TEXT_LENGTH.
export const MAX_LENGTH = 255;

export type Statement = {
    id: number;
    text: string;
    textHtml: string;
};

export type Rating = {
    statementId: number;
    value: number;
};

export type ScaleData = {
    pageId: number;
    min: number;
    max: number;
    labelMin: string;
    labelMid: string;
    labelMax: string;
    labelMinHtml: string;
    labelMidHtml: string;
    labelMaxHtml: string;
    requireAll: boolean;
    statements: Statement[];
    ownValues: Rating[];
};

export type Response = OverviewRow & {
    values: Rating[];
};

export type StatementResult = {
    id: number;
    label: string;
    // Number of ratings per value from min to max.
    counts: number[];
    count: number;
    mean: number | null;
    median: number | null;
};

export type ScaleResults = {
    available: boolean;
    min: number;
    max: number;
    statements: StatementResult[];
};

/**
 * Get the values of a scale.
 *
 * @param {number} min
 * @param {number} max
 * @returns {number[]}
 */
export const scaleValues = (min: number, max: number): number[] => Array.from({length: max - min + 1}, (_, i) => min + i);
