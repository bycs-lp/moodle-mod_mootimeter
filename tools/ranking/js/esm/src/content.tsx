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
 * Question view of the ranking tool: participants suggest statements in the collection phase and sort or vote them in
 * the ranking phase, moderators manage the statements.
 *
 * @module     mootimetertool_ranking/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useEffect, useRef, useState} from 'react';
import {ApiError, post, remove} from '@moodle/lms/mod_mootimeter/lib/api';
import {
    AnonymityHint, FormattedHtml, Loading, Notification, QuestionHeader, SubmitButton,
} from '@moodle/lms/mod_mootimeter/lib/components';
import {useFocusFallback, useResource, useStrings, useSubmission} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {addToast, confirmDelete, displayError, plainText} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import Manage, {ManageActions} from './manage';
import {PhaseToggle} from './phase';
import Sortable from './sortable';
import {COMPONENT, fill, MAX_LENGTH, type Item, type RankingData} from './types';
import {isOwnBlocked, VoteButtons, VotesLeft} from './votes';

type PhaseProps = ToolViewProps & {
    data: RankingData;
    onProblem: (error: unknown) => void;
    // Whether a submission is being sent.
    busy: boolean;
    // Send a submission unless one is being sent, resolves to whether it succeeded.
    send: (request: () => Promise<unknown>) => Promise<boolean>;
};

/**
 * Keep the order the participant arranged when the statements are reloaded: known statements keep their place and get
 * the new texts, new statements are added at the end.
 *
 * @param {Item[]} current the order of the participant
 * @param {Item[]} items the reloaded statements
 * @returns {Item[]}
 */
const keepOrder = (current: Item[], items: Item[]): Item[] => {
    const byid = new Map(items.map((item) => [item.id, item]));
    const kept = current.filter((item) => byid.has(item.id)).map((item) => byid.get(item.id) as Item);
    const keptids = new Set(kept.map((item) => item.id));
    return [...kept, ...items.filter((item) => !keptids.has(item.id))];
};

/**
 * Collection phase: participants suggest statements and see all suggestions.
 *
 * @param {PhaseProps} props
 * @returns {React.JSX.Element}
 */
function Collect({page, data, isModerator, refresh, busy, send}: PhaseProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['suggest', 'suggestitem', 'suggestionsleft', 'noitems', 'collecting', 'deleteitem',
        'deleteitem_confirm']);
    const [text, setText] = useState('');

    const suggest = async(e: React.FormEvent) => {
        e.preventDefault();
        if (await send(() => post(COMPONENT, `/pages/${page.id}/items`, {text}))) {
            setText('');
            refresh();
        }
    };
    const removeItem = async(item: Item) => {
        if (await confirmDelete(s.deleteitem, s.deleteitem_confirm)) {
            remove(COMPONENT, `/pages/${page.id}/items/${item.id}`).then(refresh).catch(displayError);
        }
    };
    const cansuggest = page.submissionOpen && (data.suggestionsLeft === null || data.suggestionsLeft > 0);
    const list = useFocusFallback<HTMLUListElement>(cansuggest);

    return (
        <>
            <Notification type="info" icon="fa-lightbulb" text={s.collecting} />
            {cansuggest && (
                <form onSubmit={suggest} className="mootimetertool-ranking-suggest">
                    <input
                        type="text"
                        className="mootimeter-input mootimeterfullwidth"
                        maxLength={MAX_LENGTH}
                        aria-label={s.suggestitem}
                        placeholder={s.suggestitem}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                    <SubmitButton label={s.suggest} busy={busy} disabled={!text.trim()} className="mootimeter-btn" />
                    <AnonymityHint page={page} isModerator={isModerator} />
                </form>
            )}
            {data.suggestionsLeft !== null && (
                <p className="small" aria-live="polite">{fill(s.suggestionsleft, data.suggestionsLeft)}</p>
            )}
            {!data.items.length && <p>{s.noitems}</p>}
            <ul className="mootimetertool-ranking-list list-unstyled" data-region="suggestions" ref={list} tabIndex={-1}>
                {data.items.map((item) => (
                    <li key={item.id} className="mootimetertool-ranking-entry">
                        <FormattedHtml html={item.textHtml} className="mootimetertool-ranking-text" />
                        {item.isOwn && page.submissionOpen && (
                            <button
                                type="button"
                                className="btn btn-link p-1"
                                title={s.deleteitem}
                                aria-label={`${s.deleteitem}: ${plainText(item.textHtml)}`}
                                onClick={() => removeItem(item)}
                            >
                                <i className="icon fa fa-trash" aria-hidden="true"></i>
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}

/**
 * Ranking phase: participants bring the statements into an order and submit it.
 *
 * @param {PhaseProps} props
 * @returns {React.JSX.Element}
 */
function Rank({page, data, isModerator, refresh, busy, send}: PhaseProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['submit', 'submitted', 'rankinghint', 'ranked', 'noitems']);
    const [order, setOrder] = useState<Item[]>(data.items);
    const key = JSON.stringify(data.items.map((item) => [item.id, item.textHtml]));
    const ownkey = JSON.stringify(data.ownRanking);

    // A changed text of a statement must not discard the order the participant arranged, a stored ranking replaces it.
    useEffect(() => setOrder((current) => keepOrder(current, data.items)), [key]);
    useEffect(() => setOrder(data.items), [ownkey]);

    if (!data.items.length) {
        return <p>{s.noitems}</p>;
    }

    const submit = async(e: React.FormEvent) => {
        e.preventDefault();
        if (await send(() => post(COMPONENT, `/pages/${page.id}/responses`, {itemIds: order.map((item) => item.id)}))) {
            addToast(s.submitted);
            refresh();
        }
    };

    return (
        <form onSubmit={submit} className="mootimetertool-ranking">
            <p className="small">{data.ownRanking.length ? s.ranked : s.rankinghint}</p>
            <Sortable<Item>
                items={order}
                keyOf={(item) => item.id}
                labelOf={(item) => plainText(item.textHtml)}
                render={(item) => <FormattedHtml html={item.textHtml} />}
                onChange={setOrder}
                disabled={!page.submissionOpen}
            />
            {page.submissionOpen && <SubmitButton label={s.submit} busy={busy} />}
            <AnonymityHint page={page} isModerator={isModerator} />
        </form>
    );
}

/**
 * Ranking by votes: participants vote statements up or down within their budget.
 *
 * @param {PhaseProps} props
 * @returns {React.JSX.Element}
 */
function Vote(props: PhaseProps): React.JSX.Element {
    const {page, data, isModerator} = props;
    const s = useStrings(COMPONENT, ['votehint', 'noitems', 'ownitem']);

    if (!data.items.length) {
        return <p>{s.noitems}</p>;
    }
    return (
        <div className="mootimetertool-ranking">
            <p className="small">{s.votehint}</p>
            <AnonymityHint page={page} isModerator={isModerator} />
            <VotesLeft data={data} />
            <ul className="mootimetertool-ranking-list list-unstyled" data-region="votes">
                {data.items.map((item) => (
                    <li key={item.id} className="mootimetertool-ranking-entry">
                        <span className="mootimetertool-ranking-text">
                            <FormattedHtml html={item.textHtml} />
                            {isOwnBlocked(item, data, isModerator) && <span className="small d-block">{s.ownitem}</span>}
                        </span>
                        <VoteButtons {...props} item={item} />
                    </li>
                ))}
            </ul>
        </div>
    );
}

/**
 * Get the view of the current user and phase.
 *
 * @param {PhaseProps} props
 * @returns {React.JSX.Element}
 */
function contentOf(props: PhaseProps): React.JSX.Element {
    if (props.isModerator) {
        return <Manage {...props} />;
    }
    if (props.data.phase === 'collect') {
        return <Collect {...props} />;
    }
    return props.data.method === 'votes' ? <Vote {...props} /> : <Rank {...props} />;
}

/**
 * Shows the phase of the page.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Content(props: ToolViewProps): React.JSX.Element {
    const {page, settingsVersion, answersVersion} = props;
    // With every answer: moderators see the locking, voting participants the live scores. Other participants do not need
    // the answers of others. Reloading keeps an unsubmitted ranking, the pseudo-random order of the statements is stable.
    const live = useRef(true);
    const loadedAnswers = useRef(answersVersion);
    if (live.current) {
        loadedAnswers.current = answersVersion;
    }
    const data = useResource<RankingData>(COMPONENT, `/pages/${page.id}`, [settingsVersion, loadedAnswers.current]);
    if (data) {
        live.current = props.isModerator || (data.method === 'votes' && data.showScores);
    }
    const submission = useSubmission(page.submissionOpen, page.closesAt);

    if (!data) {
        return <Loading />;
    }

    const onProblem = (error: unknown) => {
        if (error === null) {
            submission.setProblem('');
        } else if (error instanceof ApiError && [409, 412, 422].includes(error.status)) {
            submission.setProblem(error.message);
        } else {
            displayError(error);
        }
    };

    const manage = props.isModerator;

    return (
        <div className="mootimeter-colcontent-preview mootimeter-width-m mootimetertool-ranking-content">
            <QuestionHeader page={page} actions={manage ? (
                <>
                    <ManageActions {...props} data={data} onProblem={onProblem} />
                    <PhaseToggle page={page} data={data} refresh={props.refresh} />
                </>
            ) : undefined}>
                {submission.problem && <Notification type="warning" icon="fa-exclamation" text={submission.problem} />}
            </QuestionHeader>
            {contentOf({...props, data, onProblem, busy: submission.busy, send: submission.run})}
        </div>
    );
}
