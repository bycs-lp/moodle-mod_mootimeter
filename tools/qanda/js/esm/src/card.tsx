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
 * Card of a question with votes and moderation.
 *
 * @module     mootimetertool_qanda/card
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {patch, remove} from '@moodle/lms/mod_mootimeter/lib/api';
import {TransparentButton} from '@moodle/lms/mod_mootimeter/lib/components';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {confirmDelete, displayError} from '@moodle/lms/mod_mootimeter/lib/moodle';
import {COMPONENT, type Question} from './types';

export const STRINGS = [
    'answered', 'pinned', 'hidden', 'yourquestion', 'votes', 'vote', 'unvote', 'addvote', 'removevote', 'markanswered',
    'markopen', 'pin', 'unpin', 'hide', 'show', 'deletequestion', 'deletequestion_confirm', 'ownquestion', 'questionclosed',
    'novotesleft',
] as const;

type Strings = Record<typeof STRINGS[number], string>;

type VotesProps = {
    question: Question;
    s: Strings;
    // Whether vote buttons are shown at all, i.e. on the wall while the submission is open.
    votable: boolean;
    votesPerQuestion: number;
    canVote: boolean;
    allowOwnVotes: boolean;
    onVote?: (question: Question, weight: number) => void;
};

/**
 * Get why the current user can not give another vote for a question.
 *
 * @param {Question} question
 * @param {Strings} s
 * @param {boolean} canVote whether the user has votes left
 * @param {boolean} allowOwnVotes whether the user may vote for own questions
 * @returns {string} the reason, empty if voting is possible
 */
const blockedReason = (question: Question, s: Strings, canVote: boolean, allowOwnVotes: boolean): string => {
    if (question.isOwn && !allowOwnVotes) {
        return s.ownquestion;
    }
    if (question.answered) {
        return s.questionclosed;
    }
    return canVote ? '' : s.novotesleft;
};

/**
 * Number of votes with the buttons to vote: a toggle with one vote per question, up and down buttons otherwise.
 *
 * @param {VotesProps} props
 * @returns {React.JSX.Element}
 */
function Votes({question, s, votable, votesPerQuestion, canVote, allowOwnVotes, onVote}: VotesProps): React.JSX.Element {
    const multiple = votable && votesPerQuestion > 1;
    const blocked = blockedReason(question, s, canVote, allowOwnVotes);
    // Own and answered questions can not be voted at all, withdrawing stays possible without votes left.
    const closed = (question.isOwn && !allowOwnVotes) || question.answered;
    let toggleTitle = question.myWeight ? s.unvote : s.vote;
    if (blocked && (closed || !question.myWeight)) {
        toggleTitle = blocked;
    }
    return (
        <div className="mootimetertool-qanda-votes" aria-label={`${question.votes} ${s.votes}`}>
            {multiple && (
                <button
                    type="button"
                    className="btn btn-link p-0"
                    title={blocked || s.addvote}
                    aria-label={`${s.addvote}: ${question.text}`}
                    disabled={Boolean(blocked) || question.myWeight >= votesPerQuestion}
                    onClick={() => onVote?.(question, question.myWeight + 1)}
                >
                    <i className="icon fa fa-caret-up fa-light" aria-hidden="true"></i>
                </button>
            )}
            {votable && !multiple && (
                <button
                    type="button"
                    className={`btn btn-sm ${question.myWeight ? 'btn-primary' : 'btn-outline-primary'}`}
                    title={toggleTitle}
                    aria-label={`${s.vote}: ${question.text}`}
                    aria-pressed={question.myWeight > 0}
                    disabled={closed || (Boolean(blocked) && question.myWeight === 0)}
                    onClick={() => onVote?.(question, question.myWeight ? 0 : 1)}
                >
                    <i className="icon fa fa-thumbs-up fa-light" aria-hidden="true"></i>
                </button>
            )}
            <span className="mootimetertool-qanda-votecount" data-region="votes">{question.votes}</span>
            {multiple && (
                <button
                    type="button"
                    className="btn btn-link p-0"
                    title={s.removevote}
                    aria-label={`${s.removevote}: ${question.text}`}
                    disabled={closed || question.myWeight === 0}
                    onClick={() => onVote?.(question, question.myWeight - 1)}
                >
                    <i className="icon fa fa-caret-down fa-light" aria-hidden="true"></i>
                </button>
            )}
            {multiple && question.myWeight > 0 && (
                <span className="small text-body-secondary" data-region="myweight">+{question.myWeight}</span>
            )}
        </div>
    );
}

type ActionsProps = {
    pageId: number;
    question: Question;
    s: Strings;
    isModerator: boolean;
    onChanged?: () => void;
};

/**
 * Buttons to answer, pin, hide and delete a question; authors may only delete.
 *
 * @param {ActionsProps} props
 * @returns {React.JSX.Element}
 */
function Actions({pageId, question, s, isModerator, onChanged}: ActionsProps): React.JSX.Element {
    const path = `/pages/${pageId}/questions/${question.id}`;
    const change = (body: Record<string, unknown>) => {
        patch(COMPONENT, path, body).then(() => onChanged?.()).catch(displayError);
    };
    const deleteQuestion = async() => {
        if (await confirmDelete(s.deletequestion, s.deletequestion_confirm)) {
            remove(COMPONENT, path).then(() => onChanged?.()).catch(displayError);
        }
    };

    return (
        <div className="mootimetertool-qanda-actions">
            {isModerator && (
                <>
                    <TransparentButton
                        icon={question.answered ? 'fa-undo' : 'fa-check'}
                        title={question.answered ? s.markopen : s.markanswered}
                        className="text-body"
                        onClick={() => change({answered: !question.answered})}
                    />
                    <TransparentButton
                        icon="fa-thumb-tack"
                        title={question.pinned ? s.unpin : s.pin}
                        className={question.pinned ? 'text-warning' : 'text-body'}
                        onClick={() => change({pinned: !question.pinned})}
                    />
                    <TransparentButton
                        icon={question.hidden ? 'fa-eye' : 'fa-eye-slash'}
                        title={question.hidden ? s.show : s.hide}
                        className="text-body"
                        onClick={() => change({hidden: !question.hidden})}
                    />
                </>
            )}
            <TransparentButton icon="fa-trash" title={s.deletequestion} className="text-body" onClick={deleteQuestion} />
        </div>
    );
}

/**
 * Whether the question at the index is the first answered one after open questions. Answered questions come last.
 *
 * @param {Question[]} questions
 * @param {number} index
 * @returns {boolean}
 */
export const startsAnswered = (questions: Question[], index: number): boolean =>
    index > 0 && questions[index].answered && !questions[index - 1].answered;

/**
 * Line between the open and the answered questions.
 *
 * @returns {React.JSX.Element}
 */
export function AnsweredSeparator(): React.JSX.Element {
    return <li className="mootimetertool-qanda-separator" role="separator" aria-hidden="true"></li>;
}

type CardProps = {
    pageId: number;
    question: Question;
    // Moderation and votes are only offered with the handlers.
    isModerator?: boolean;
    canDeleteOwn?: boolean;
    votesPerQuestion?: number;
    canVote?: boolean;
    allowOwnVotes?: boolean;
    onVote?: (question: Question, weight: number) => void;
    onChanged?: () => void;
    large?: boolean;
};

/**
 * A question with its votes, badges, the vote buttons and the moderation buttons.
 *
 * @param {CardProps} props
 * @returns {React.JSX.Element}
 */
export default function QuestionCard(props: CardProps): React.JSX.Element {
    const {pageId, question, isModerator = false, canDeleteOwn = false, votesPerQuestion = 1, canVote = false} = props;
    const {allowOwnVotes = false} = props;
    const {onVote, onChanged, large = false} = props;
    const s = useStrings(COMPONENT, STRINGS) as Strings;
    const classes = ['mootimetertool-qanda-card'];
    if (large) {
        classes.push('mootimetertool-qanda-card-large');
    }
    if (question.pinned) {
        classes.push('mootimetertool-qanda-pinned');
    }
    if (question.hidden) {
        classes.push('mootimetertool-qanda-hidden');
    }
    if (question.answered) {
        classes.push('mootimetertool-qanda-isanswered');
    }

    return (
        <li className={classes.join(' ')} data-region="question" data-questionid={question.id}>
            <Votes
                question={question}
                s={s}
                votable={Boolean(onVote)}
                votesPerQuestion={votesPerQuestion}
                canVote={canVote}
                allowOwnVotes={allowOwnVotes}
                onVote={onVote}
            />
            <div className="mootimetertool-qanda-body">
                <p className="mootimetertool-qanda-text">{question.text}</p>
                <div className="mootimetertool-qanda-meta">
                    {question.pinned && <span className="badge text-bg-warning">{s.pinned}</span>}
                    {question.answered && <span className="badge text-bg-success">{s.answered}</span>}
                    {question.hidden && <span className="badge text-bg-secondary">{s.hidden}</span>}
                    {question.isOwn && <span className="badge text-bg-info">{s.yourquestion}</span>}
                    {!large && <span className="small text-body-secondary">{question.fullName}</span>}
                </div>
            </div>
            {(isModerator || (canDeleteOwn && question.isOwn)) && (
                <Actions pageId={pageId} question={question} s={s} isModerator={isModerator} onChanged={onChanged} />
            )}
        </li>
    );
}
