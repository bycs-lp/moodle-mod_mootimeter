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
 * Answer overview of the ranking tool.
 *
 * @module     mootimetertool_ranking/overview
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {remove} from '@moodle/lms/mod_mootimeter/lib/api';
import {Loading, OverviewTable} from '@moodle/lms/mod_mootimeter/lib/components';
import {useCollection, useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {plainText} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, type RankingData, type Response} from './types';

/**
 * Table of the rankings of all participants.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function OverviewView({page, settingsVersion, answersVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings('mod_mootimeter', ['delete_single_answer_dialog_title', 'delete_single_answer_dialog_question']);
    const t = useStrings(COMPONENT, ['correctcount', 'voteup', 'votedown']);
    const data = useResource<RankingData>(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
    const responses = useCollection<Response>(COMPONENT, `/pages/${page.id}/responses?sort=id`, [answersVersion]);

    if (!data || !responses) {
        return <Loading />;
    }
    const texts = Object.fromEntries(data.items.map((item) => [item.id, plainText(item.textHtml)]));

    return (
        <OverviewTable<Response>
            rows={responses.items}
            offset={(responses.page - 1) * responses.pageSize}
            totalPages={responses.totalPages}
            currentPage={responses.page}
            onPageChange={responses.setPage}
            deleteTitle={s.delete_single_answer_dialog_title}
            deleteQuestion={s.delete_single_answer_dialog_question}
            onDelete={(row) => remove(COMPONENT, `/pages/${page.id}/responses/${row.id}`).then(refresh)}
            renderAnswer={(row) => (
                <>
                    {data.method === 'votes' ? (
                        <ul className="list-unstyled mb-0">
                            {row.votes.map((vote) => (
                                <li key={vote.itemId}>
                                    <i
                                        className={`icon fa ${vote.value > 0 ? 'fa-thumbs-up' : 'fa-thumbs-down'}`}
                                        title={vote.value > 0 ? t.voteup : t.votedown}
                                        aria-label={vote.value > 0 ? t.voteup : t.votedown}
                                    ></i>
                                    {texts[vote.itemId]}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <ol className="mb-0 ps-3">
                            {row.itemIds.map((id) => <li key={id}>{texts[id]}</li>)}
                        </ol>
                    )}
                    {row.correctCount !== null && (
                        <span className="badge text-bg-light">
                            {t.correctcount.replace('{$a->count}', String(row.correctCount))
                                .replace('{$a->total}', String(row.itemIds.length))}
                        </span>
                    )}
                </>
            )}
        />
    );
}
