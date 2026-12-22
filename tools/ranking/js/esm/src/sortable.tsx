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
 * List whose entries are reordered by drag and drop or with buttons, which also work with the keyboard.
 *
 * @module     mootimetertool_ranking/sortable
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useEffect, useRef, useState, type ReactNode} from 'react';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {COMPONENT, move} from './types';

type SortableProps<T> = {
    items: T[];
    keyOf: (item: T) => number;
    labelOf: (item: T) => string;
    render: (item: T, index: number) => ReactNode;
    onChange: (items: T[]) => void;
    disabled?: boolean;
};

/**
 * Numbered list with a drag handle and move buttons per entry. The new position is announced to screen readers.
 *
 * @param {SortableProps} props
 * @returns {React.JSX.Element}
 */
export default function Sortable<T>(props: SortableProps<T>): React.JSX.Element {
    const {items, keyOf, labelOf, render, onChange, disabled = false} = props;
    const s = useStrings(COMPONENT, ['moveup', 'movedown', 'movedto']);
    const [dragged, setDragged] = useState<number | null>(null);
    const [over, setOver] = useState<number | null>(null);
    const [announcement, setAnnouncement] = useState('');
    const list = useRef<HTMLOListElement>(null);
    // The button to focus after a move: the moved entry keeps the focus, also if it reached an end of the list.
    const [focus, setFocus] = useState<{key: number; direction: 'up' | 'down'} | null>(null);

    useEffect(() => {
        if (!focus || !list.current) {
            return;
        }
        const buttons = list.current.querySelectorAll<HTMLButtonElement>(`[data-key="${focus.key}"] button[data-direction]`);
        const preferred = Array.from(buttons).find((button) => button.dataset.direction === focus.direction);
        const target = preferred && !preferred.disabled ? preferred : Array.from(buttons).find((button) => !button.disabled);
        target?.focus();
        setFocus(null);
    }, [focus, items]);

    const moveTo = (from: number, to: number, direction?: 'up' | 'down') => {
        if (to < 0 || to >= items.length || from === to) {
            return;
        }
        onChange(move(items, from, to));
        setAnnouncement(s.movedto.replace('{$a->item}', labelOf(items[from])).replace('{$a->position}', String(to + 1)));
        if (direction) {
            setFocus({key: keyOf(items[from]), direction});
        }
    };
    const classesOf = (index: number) => {
        const classes = ['mootimetertool-ranking-entry'];
        if (over === index && dragged !== index) {
            classes.push('mootimetertool-ranking-over');
        }
        if (dragged === index) {
            classes.push('mootimetertool-ranking-dragged');
        }
        return classes.join(' ');
    };
    const drop = (index: number) => {
        if (dragged !== null) {
            moveTo(dragged, index);
        }
        setDragged(null);
        setOver(null);
    };

    return (
        <>
            <ol className="mootimetertool-ranking-list list-unstyled" data-region="sortable" ref={list}>
                {items.map((item, index) => (
                    <li
                        key={keyOf(item)}
                        data-key={keyOf(item)}
                        className={classesOf(index)}
                        draggable={!disabled}
                        onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'move';
                            setDragged(index);
                        }}
                        onDragOver={(e) => {
                            if (dragged !== null) {
                                e.preventDefault();
                                setOver(index);
                            }
                        }}
                        onDragEnd={() => {
                            setDragged(null);
                            setOver(null);
                        }}
                        onDrop={(e) => {
                            e.preventDefault();
                            drop(index);
                        }}
                    >
                        <span className="mootimetertool-ranking-place" aria-hidden="true">{index + 1}</span>
                        {!disabled && (
                            <i className="icon fa fa-grip-vertical mootimetertool-ranking-handle" aria-hidden="true"></i>
                        )}
                        <span className="mootimetertool-ranking-text">{render(item, index)}</span>
                        {!disabled && (
                            <span className="mootimetertool-ranking-buttons">
                                <button
                                    type="button"
                                    className="btn btn-link p-1"
                                    title={s.moveup}
                                    aria-label={`${s.moveup}: ${labelOf(item)}`}
                                    disabled={index === 0}
                                    data-direction="up"
                                    onClick={() => moveTo(index, index - 1, 'up')}
                                >
                                    <i className="icon fa fa-arrow-up" aria-hidden="true"></i>
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-link p-1"
                                    title={s.movedown}
                                    aria-label={`${s.movedown}: ${labelOf(item)}`}
                                    disabled={index === items.length - 1}
                                    data-direction="down"
                                    onClick={() => moveTo(index, index + 1, 'down')}
                                >
                                    <i className="icon fa fa-arrow-down" aria-hidden="true"></i>
                                </button>
                            </span>
                        )}
                    </li>
                ))}
            </ol>
            <span className="visually-hidden" aria-live="polite">{announcement}</span>
        </>
    );
}
