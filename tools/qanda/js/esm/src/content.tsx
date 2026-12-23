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
 * Question view of the Q&A wall: ask questions and vote for the questions of others.
 *
 * @module     mootimetertool_qanda/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useEffect, useState} from 'react';
import {ApiError, post, put} from '@moodle/lms/mod_mootimeter/lib/api';
import {AnonymityHint, Loading, Notification, QuestionHeader, SubmitButton} from '@moodle/lms/mod_mootimeter/lib/components';
import {
    useCollection, useFocusFallback, useResource, useStrings, useSubmission,
} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {displayError} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import QuestionCard, {AnsweredSeparator, startsAnswered} from './card';
import {COMPONENT, type Order, type QandaData, type Question} from './types';

// The largest page of the collections of the API.
const PAGE_SIZE = 100;

type ListProps = ToolViewProps & {
    data: QandaData;
    order: Order;
    onProblem: (message: string) => void;
};

/**
 * Questions of a status, with votes shown at once and corrected by the response of the server.
 *
 * @param {ListProps} props
 * @returns {React.JSX.Element}
 */
function QuestionList({page, isModerator, answersVersion, refresh, data, order, onProblem}: ListProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['noquestions']);
    const c = useStrings('core', ['previous', 'next']);
    // Moderators also see the hidden questions, greyed out like the answered ones.
    const status = isModerator ? 'all' : 'visible';
    const path = `/pages/${page.id}/questions?status=${status}&order=${order}&pagesize=${PAGE_SIZE}`;
    const questions = useCollection<Question>(COMPONENT, path, [answersVersion]);
    // Votes of the current user that are not confirmed by a reload yet.
    const [pending, setPending] = useState<Record<number, number>>({});
    const key = JSON.stringify(questions?.items.map((q) => [q.id, q.votes, q.myWeight]));

    useEffect(() => setPending({}), [key]);

    if (!questions) {
        return <Loading />;
    }

    const vote = async(question: Question, weight: number) => {
        setPending((current) => ({...current, [question.id]: weight}));
        try {
            await put(COMPONENT, `/pages/${page.id}/questions/${question.id}/vote`, {weight});
            onProblem('');
            refresh();
        } catch (error) {
            setPending((current) => Object.fromEntries(Object.entries(current).filter(([id]) => Number(id) !== question.id)));
            if (error instanceof ApiError && [409, 422].includes(error.status)) {
                onProblem(error.message);
            } else {
                displayError(error);
            }
        }
    };
    const shown = questions.items.map((question) => (question.id in pending
        ? {...question, myWeight: pending[question.id], votes: question.votes + pending[question.id] - question.myWeight}
        : question));
    const canvote = page.submissionOpen && (data.votesLeft === null || data.votesLeft > 0);

    return (
        <>
            {!shown.length && <p className="text-body-secondary">{s.noquestions}</p>}
            <ul className="mootimetertool-qanda-list list-unstyled" data-region="questions">
                {shown.map((question, index) => (
                    <React.Fragment key={question.id}>
                        {startsAnswered(shown, index) && <AnsweredSeparator />}
                        <QuestionCard
                            pageId={page.id}
                            question={question}
                            isModerator={isModerator}
                            canDeleteOwn={page.submissionOpen}
                            votesPerQuestion={data.votesPerQuestion}
                            canVote={canvote}
                            // Moderators may always vote for their own questions.
                            allowOwnVotes={data.allowOwnVotes || isModerator}
                            onVote={page.submissionOpen ? vote : undefined}
                            onChanged={refresh}
                        />
                    </React.Fragment>
                ))}
            </ul>
            {questions.totalPages > 1 && (
                <div className="d-flex gap-2 justify-content-center">
                    <button type="button" className="btn btn-secondary btn-sm" disabled={questions.page <= 1}
                        onClick={() => questions.setPage(questions.page - 1)}>{c.previous}</button>
                    <span>{questions.page} / {questions.totalPages}</span>
                    <button type="button" className="btn btn-secondary btn-sm" disabled={questions.page >= questions.totalPages}
                        onClick={() => questions.setPage(questions.page + 1)}>{c.next}</button>
                </div>
            )}
        </>
    );
}

/**
 * The form to ask a question, the order switch and the lists of open and answered questions.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Content(props: ToolViewProps): React.JSX.Element {
    const {page, isModerator, settingsVersion, answersVersion, refresh} = props;
    const s = useStrings(COMPONENT, [
        'ask', 'askquestion', 'charactersleft', 'order', 'order_top', 'order_new', 'votesleft', 'questionsleft', 'namevisible',
    ]);
    const data = useResource<QandaData>(COMPONENT, `/pages/${page.id}`, [settingsVersion, answersVersion]);
    const [text, setText] = useState('');
    const submission = useSubmission(page.submissionOpen, page.closesAt);
    const [order, setOrder] = useState<Order>('top');
    const canask = page.submissionOpen && data !== null && (data.questionsLeft === null || data.questionsLeft > 0);
    const toolbar = useFocusFallback<HTMLDivElement>(canask);

    if (!data) {
        return <Loading />;
    }

    const ask = async(e: React.FormEvent) => {
        e.preventDefault();
        if (await submission.run(() => post(COMPONENT, `/pages/${page.id}/questions`, {text}))) {
            setText('');
            refresh();
        }
    };
    const fill = (template: string, value: number) => template.replace('{$a}', String(value));

    return (
        <div className="mootimeter-colcontent-preview mootimeter-width-m mootimetertool-qanda">
            <QuestionHeader page={page}>
                {submission.problem && <Notification type="warning" icon="fa-exclamation" text={submission.problem} />}
            </QuestionHeader>

            {canask && (
                <form onSubmit={ask} className="mootimetertool-qanda-ask">
                    <textarea
                        className="form-control"
                        rows={2}
                        maxLength={data.maxLength}
                        aria-label={s.askquestion}
                        placeholder={s.askquestion}
                        value={text}
                        onChange={(e) => {
                            setText(e.target.value);
                            submission.setProblem('');
                        }}
                    />
                    <div className="d-flex justify-content-between align-items-center">
                        <span className="small text-body-secondary" aria-live="polite">
                            {fill(s.charactersleft, data.maxLength - text.length)}
                            {data.questionsLeft !== null && ` · ${fill(s.questionsleft, data.questionsLeft)}`}
                        </span>
                        <SubmitButton label={s.ask} busy={submission.busy} disabled={!text.trim()} className="mootimeter-btn" />
                    </div>
                    <AnonymityHint page={page} isModerator={isModerator} named={s.namevisible} />
                </form>
            )}

            <div className="mootimetertool-qanda-toolbar" ref={toolbar} tabIndex={-1}>
                {/* The order by time could reveal who asked in the anonymous mode. */}
                {!page.anonymousMode && (
                    <div className="btn-group btn-group-sm" role="group" aria-label={s.order}>
                        {(['top', 'new'] as const).map((value) => (
                            <button
                                key={value}
                                type="button"
                                className={`btn ${order === value ? 'btn-primary' : 'btn-outline-primary'}`}
                                aria-pressed={order === value}
                                onClick={() => setOrder(value)}
                            >
                                {s[`order_${value}`]}
                            </button>
                        ))}
                    </div>
                )}
                {data.votesLeft !== null && (
                    <span className="small" data-region="votesleft" aria-live="polite">{fill(s.votesleft, data.votesLeft)}</span>
                )}
            </div>

            <QuestionList {...props} data={data} order={order} onProblem={submission.setProblem} />
        </div>
    );
}
