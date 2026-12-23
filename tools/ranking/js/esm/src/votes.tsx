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
 * Up and down vote buttons of a statement and the remaining votes, used by participants and moderators.
 *
 * @module     mootimetertool_ranking/votes
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {put} from '@moodle/lms/mod_mootimeter/lib/api';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {plainText} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {PageInfo} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, fill, type Item, type RankingData} from './types';

type VoteButtonsProps = {
    page: PageInfo;
    data: RankingData;
    item: Item;
    isModerator: boolean;
    refresh: () => void;
    onProblem: (error: unknown) => void;
};

/**
 * Whether the user may not vote for a statement because it is the own one. Moderators may always do so.
 *
 * @param {Item} item
 * @param {RankingData} data
 * @param {boolean} isModerator
 * @returns {boolean}
 */
export const isOwnBlocked = (item: Item, data: RankingData, isModerator: boolean): boolean =>
    item.isOwn && !data.allowOwnVotes && !isModerator;

/**
 * The score, if shown, and the buttons to vote a statement up or down. A second click withdraws the vote.
 *
 * @param {VoteButtonsProps} props
 * @returns {React.JSX.Element}
 */
export function VoteButtons({page, data, item, isModerator, refresh, onProblem}: VoteButtonsProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['voteup', 'votedown', 'ownitem', 'score']);

    const vote = async(value: number) => {
        try {
            await put(COMPONENT, `/pages/${page.id}/items/${item.id}/vote`, {value: item.myVote === value ? 0 : value});
            onProblem(null);
            refresh();
        } catch (error) {
            onProblem(error);
        }
    };
    const ownblocked = isOwnBlocked(item, data, isModerator);
    const button = (value: number) => {
        const label = value > 0 ? s.voteup : s.votedown;
        const left = value > 0 ? data.upvotesLeft : data.downvotesLeft;
        const pressed = item.myVote === value;
        return (
            <button
                type="button"
                className={`btn btn-sm ${pressed ? 'btn-primary' : 'btn-outline-primary'}`}
                title={ownblocked ? s.ownitem : label}
                aria-label={`${label}: ${plainText(item.textHtml)}`}
                aria-pressed={pressed}
                disabled={!page.submissionOpen || ownblocked || (!pressed && left === 0)}
                onClick={() => vote(value)}
            >
                <i className={`icon fa ${value > 0 ? 'fa-thumbs-up' : 'fa-thumbs-down'}`} aria-hidden="true"></i>
            </button>
        );
    };

    return (
        <>
            {item.score !== null && <span className="mootimetertool-ranking-score" title={s.score}>{item.score}</span>}
            <span className="mootimetertool-ranking-buttons gap-1">
                {button(1)}
                {button(-1)}
            </span>
        </>
    );
}

type VotesLeftProps = {
    data: RankingData;
};

/**
 * The remaining up and down votes of the current user.
 *
 * @param {VotesLeftProps} props
 * @returns {React.JSX.Element}
 */
export function VotesLeft({data}: VotesLeftProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['upvotesleft', 'downvotesleft']);
    return (
        <p className="small" aria-live="polite" data-region="votesleft">
            {data.upvotesLeft !== null && fill(s.upvotesleft, data.upvotesLeft)}
            {data.upvotesLeft !== null && data.downvotesLeft !== null && ' · '}
            {data.downvotesLeft !== null && fill(s.downvotesleft, data.downvotesLeft)}
        </p>
    );
}
