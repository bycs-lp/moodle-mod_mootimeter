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
 * Moderator view of a ranking page: the statements are corrected and deleted here, added and ordered in modals.
 *
 * @module     mootimetertool_ranking/manage
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {etagOf, patch, remove} from '@moodle/lms/mod_mootimeter/lib/api';
import {Notification, TextSetting, TransparentButton} from '@moodle/lms/mod_mootimeter/lib/components';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {confirmDelete, displayError, plainText, showReactModal} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {AddItemModal, CorrectOrderModal} from './modals';
import {VoteButtons, VotesLeft} from './votes';
import {COMPONENT, MAX_LENGTH, type Item, type RankingData} from './types';

type ManageProps = ToolViewProps & {
    data: RankingData;
    onProblem: (error: unknown) => void;
};

/**
 * The small buttons next to the tool name: add a statement and define the correct order.
 *
 * @param {ManageProps} props
 * @returns {React.JSX.Element|null}
 */
export function ManageActions({page, data, refresh}: ManageProps): React.JSX.Element | null {
    const s = useStrings(COMPONENT, ['additem', 'definecorrectorder']);
    if (page.hasAnswers) {
        return null;
    }
    const add = () => {
        showReactModal(s.additem, AddItemModal, {pageId: page.id, onChanged: refresh}).catch(displayError);
    };
    const order = () => {
        // The order is a draft of the loaded statements, it is rejected if they are outdated.
        const props = {pageId: page.id, items: data.items, etag: etagOf(data), onChanged: refresh};
        showReactModal(s.definecorrectorder, CorrectOrderModal, props, true).catch(displayError);
    };
    return (
        <>
            <TransparentButton icon="fa-plus" title={s.additem} className="text-body" onClick={add} />
            {data.useCorrectOrder && data.items.length > 1 && (
                <TransparentButton icon="fa-sort" title={s.definecorrectorder} className="text-body" onClick={order} />
            )}
        </>
    );
}

/**
 * The list of statements with the tools of moderators.
 *
 * @param {ManageProps} props
 * @returns {React.JSX.Element}
 */
export default function Manage(props: ManageProps): React.JSX.Element {
    const {page, data, refresh} = props;
    // Moderators vote like participants once the statements are ranked by votes.
    const voting = data.method === 'votes' && data.phase === 'rank';
    const s = useStrings(COMPONENT, [
        'edititem', 'deleteitem', 'deleteitem_confirm', 'noitems_teacher', 'itemslocked', 'suggestedby',
        'correctorder_defined',
    ]);
    const locked = page.hasAnswers;
    const path = `/pages/${page.id}/items`;

    const removeItem = async(item: Item) => {
        if (await confirmDelete(s.deleteitem, s.deleteitem_confirm)) {
            remove(COMPONENT, `${path}/${item.id}`).then(refresh).catch(displayError);
        }
    };

    return (
        <div className="mootimetertool-ranking">
            {locked && <Notification type="info" icon="fa-lock" text={s.itemslocked} />}
            {!data.items.length && <p>{s.noitems_teacher}</p>}
            {data.useCorrectOrder && data.items.length > 1 && <p className="small mb-0">{s.correctorder_defined}</p>}
            {voting && data.items.length > 0 && <VotesLeft data={data} />}
            <ol className="mootimetertool-ranking-list list-unstyled" data-region="items">
                {data.items.map((item, index) => (
                    <li key={item.id} className="mootimetertool-ranking-entry">
                        <span className="mootimetertool-ranking-place" aria-hidden="true">
                            {data.useCorrectOrder ? index + 1 : '•'}
                        </span>
                        <span className="mootimetertool-ranking-text">
                            <TextSetting
                                value={item.text}
                                label={`${s.edititem}: ${plainText(item.textHtml)}`}
                                maxLength={MAX_LENGTH}
                                onSave={(changed) => patch(COMPONENT, `${path}/${item.id}`, {text: changed}).then(refresh)}
                            />
                            {item.suggested && <span className="small d-block">{s.suggestedby}</span>}
                        </span>
                        {voting && <VoteButtons {...props} item={item} />}
                        {!locked && (
                            <TransparentButton
                                icon="fa-trash"
                                title={`${s.deleteitem}: ${plainText(item.textHtml)}`}
                                className="text-body"
                                onClick={() => removeItem(item)}
                            />
                        )}
                    </li>
                ))}
            </ol>
        </div>
    );
}
