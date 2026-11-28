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
 * Overview of all questions of the Q&A wall, including the hidden ones.
 *
 * @module     mootimetertool_qanda/overview
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useState} from 'react';
import {remove} from '@moodle/lms/mod_mootimeter/lib/api';
import {Loading, OverviewTable} from '@moodle/lms/mod_mootimeter/lib/components';
import {useCollection, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, type Question} from './types';

const FILTERS = ['all', 'open', 'answered', 'hidden'] as const;

/**
 * Table of the questions with a filter by status.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function OverviewView({page, answersVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, [
        'deletequestion', 'deletequestion_confirm', 'filter', 'filter_all', 'filter_open', 'filter_answered', 'filter_hidden',
        'answered', 'hidden', 'pinned', 'votes',
    ]);
    const [filter, setFilter] = useState<typeof FILTERS[number]>('all');
    const path = `/pages/${page.id}/questions?status=${filter}&order=new`;
    const questions = useCollection<Question>(COMPONENT, path, [answersVersion]);

    return (
        <div className="mootimeterfullwidth">
            <div className="btn-group btn-group-sm mb-2" role="group" aria-label={s.filter}>
                {FILTERS.map((value) => (
                    <button
                        key={value}
                        type="button"
                        className={`btn ${filter === value ? 'btn-primary' : 'btn-outline-primary'}`}
                        aria-pressed={filter === value}
                        onClick={() => setFilter(value)}
                    >
                        {s[`filter_${value}`]}
                    </button>
                ))}
            </div>
            {!questions ? <Loading /> : (
                <OverviewTable<Question>
                    rows={questions.items}
                    offset={(questions.page - 1) * questions.pageSize}
                    totalPages={questions.totalPages}
                    currentPage={questions.page}
                    onPageChange={questions.setPage}
                    deleteTitle={s.deletequestion}
                    deleteQuestion={s.deletequestion_confirm}
                    onDelete={(row) => remove(COMPONENT, `/pages/${page.id}/questions/${row.id}`).then(refresh)}
                    renderAnswer={(row) => (
                        <span>
                            {row.text}{' '}
                            <span className="badge text-bg-light">{row.votes} {s.votes}</span>
                            {row.pinned && <span className="badge text-bg-warning ms-1">{s.pinned}</span>}
                            {row.answered && <span className="badge text-bg-success ms-1">{s.answered}</span>}
                            {row.hidden && <span className="badge text-bg-secondary ms-1">{s.hidden}</span>}
                        </span>
                    )}
                />
            )}
        </div>
    );
}
