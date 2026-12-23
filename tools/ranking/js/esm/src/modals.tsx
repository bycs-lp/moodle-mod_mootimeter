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
 * Modals of moderators: add a statement and define the correct order.
 *
 * @module     mootimetertool_ranking/modals
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useState} from 'react';
import {ApiError, post, put} from '@moodle/lms/mod_mootimeter/lib/api';
import {FormattedHtml} from '@moodle/lms/mod_mootimeter/lib/components';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {addToast, displayError, plainText, type ModalContentProps} from '@moodle/lms/mod_mootimeter/lib/moodle';
import Sortable from './sortable';
import {COMPONENT, MAX_LENGTH, type Item} from './types';

type AddItemProps = ModalContentProps & {
    pageId: number;
    onChanged: () => void;
};

/**
 * One input line to add statements. The modal stays open, so several statements can be added in a row.
 *
 * @param {AddItemProps} props
 * @returns {React.JSX.Element}
 */
export function AddItemModal({pageId, onChanged, close}: AddItemProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['additem', 'additem_placeholder', 'itemadded']);
    const c = useStrings('core', ['closebuttontitle']);
    const [text, setText] = useState('');
    const [problem, setProblem] = useState('');

    const add = async(e: React.FormEvent) => {
        e.preventDefault();
        try {
            await post(COMPONENT, `/pages/${pageId}/items`, {text});
            addToast(s.itemadded.replace('{$a}', text.trim()));
            setText('');
            setProblem('');
            onChanged();
        } catch (error) {
            if (error instanceof ApiError && [409, 422].includes(error.status)) {
                setProblem(error.message);
            } else {
                displayError(error);
            }
        }
    };

    return (
        <form onSubmit={add}>
            <div className="input-group">
                <input
                    type="text"
                    className="form-control"
                    maxLength={MAX_LENGTH}
                    aria-label={s.additem_placeholder}
                    placeholder={s.additem_placeholder}
                    value={text}
                    autoFocus
                    onChange={(e) => {
                        setText(e.target.value);
                        setProblem('');
                    }}
                />
                <button type="submit" className="btn btn-primary" disabled={!text.trim()}>{s.additem}</button>
            </div>
            {problem && <div className="alert alert-warning mt-2 mb-0" role="alert">{problem}</div>}
            <div className="d-flex justify-content-end mt-3">
                <button type="button" className="btn btn-secondary" onClick={close}>{c.closebuttontitle}</button>
            </div>
        </form>
    );
}

type CorrectOrderProps = ModalContentProps & {
    pageId: number;
    items: Item[];
    // Entity tag of the page the statements were loaded with.
    etag?: string;
    onChanged: () => void;
};

/**
 * Sortable list to define the correct order.
 *
 * @param {CorrectOrderProps} props
 * @returns {React.JSX.Element}
 */
export function CorrectOrderModal({pageId, items, etag, onChanged, close}: CorrectOrderProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['correctorder_undefined', 'savecorrectorder']);
    const c = useStrings('core', ['cancel']);
    const [order, setOrder] = useState<Item[]>(items);

    const save = async() => {
        try {
            await put(COMPONENT, `/pages/${pageId}/items`, {items: order.map(({id, text}) => ({id, text}))}, {ifMatch: etag});
            onChanged();
            close();
        } catch (error) {
            if (error instanceof ApiError && error.status === 412) {
                // The draft is based on outdated statements, the dialog is opened again with the reloaded ones.
                close();
            }
            displayError(error);
        }
    };

    return (
        <div className="mootimetertool-ranking-modal">
            <p>{s.correctorder_undefined}</p>
            <Sortable<Item>
                items={order}
                keyOf={(item) => item.id}
                labelOf={(item) => plainText(item.textHtml)}
                render={(item) => <FormattedHtml html={item.textHtml} />}
                onChange={setOrder}
            />
            <div className="d-flex justify-content-end gap-2 mt-3">
                <button type="button" className="btn btn-secondary" onClick={close}>{c.cancel}</button>
                <button type="button" className="btn btn-primary" onClick={save}>{s.savecorrectorder}</button>
            </div>
        </div>
    );
}
