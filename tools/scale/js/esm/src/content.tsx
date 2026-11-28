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
 * Question view of the scale tool: a slider per statement.
 *
 * @module     mootimetertool_scale/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useEffect, useId, useState} from 'react';
import {ApiError, post} from '@moodle/lms/mod_mootimeter/lib/api';
import {FormattedHtml, Loading, Notification, QuestionHeader} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {addToast, displayError} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, scaleValues, type ScaleData, type Statement} from './types';

// Scales with more values only label the ends and the middle.
const MAX_LABELLED_VALUES = 11;

type SliderProps = {
    data: ScaleData;
    statement: Statement;
    value: number | null;
    disabled: boolean;
    onChange: (value: number) => void;
};

/**
 * Slider rating a statement. Until it is moved, the statement counts as not rated.
 *
 * @param {SliderProps} props
 * @returns {React.JSX.Element}
 */
function Slider({data, statement, value, disabled, onChange}: SliderProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['notrated', 'rating']);
    const id = useId();
    const {min, max} = data;
    const values = scaleValues(min, max);
    const rated = value !== null;
    const middle = Math.round((min + max) / 2);
    const plain = (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
    const names: Record<number, string> = {[middle]: data.labelMidHtml, [min]: data.labelMinHtml, [max]: data.labelMaxHtml};
    const label = (v: number) => (names[v] ? `${v} (${plain(names[v])})` : String(v));
    const select = (e: React.SyntheticEvent<HTMLInputElement>) => onChange(Number(e.currentTarget.value));

    return (
        <div className={`mootimetertool-scale-statement${rated ? '' : ' mootimetertool-scale-unrated'}`}>
            {statement.textHtml && <FormattedHtml tag="div" html={statement.textHtml} className="mootimetertool-scale-text" />}
            <div className="mootimetertool-scale-slider">
                <input
                    type="range"
                    className="form-range"
                    min={min}
                    max={max}
                    step={1}
                    list={`${id}-ticks`}
                    value={value ?? middle}
                    disabled={disabled}
                    aria-label={plain(statement.textHtml) || s.rating}
                    aria-valuetext={value === null ? s.notrated : label(value)}
                    onChange={select}
                    // A click on the preset middle does not change the value, it rates the statement nevertheless.
                    onPointerUp={select}
                />
                <output className="mootimetertool-scale-value" aria-hidden="true">{value ?? '–'}</output>
            </div>
            <datalist id={`${id}-ticks`}>
                {values.map((v) => <option key={v} value={v} />)}
            </datalist>
            {values.length <= MAX_LABELLED_VALUES && (
                <div className="mootimetertool-scale-ticks" aria-hidden="true">
                    {values.map((v) => <span key={v}>{v}</span>)}
                </div>
            )}
            <div className="mootimetertool-scale-labels" aria-hidden="true">
                <FormattedHtml html={data.labelMinHtml} />
                <FormattedHtml html={data.labelMidHtml} />
                <FormattedHtml html={data.labelMaxHtml} />
            </div>
        </div>
    );
}

/**
 * Lets participants rate the statements and submit their ratings.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Content({page, isModerator, settingsVersion, answersVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['submit', 'submitted', 'allstatementsrequired']);
    // Moderators reload with every answer, participants only with their own.
    const data = useResource<ScaleData>(COMPONENT, `/pages/${page.id}`, [settingsVersion, isModerator ? answersVersion : 0]);
    const [values, setValues] = useState<Record<number, number>>({});
    const [problem, setProblem] = useState('');
    const own = JSON.stringify(data?.ownValues ?? []);

    useEffect(() => {
        setValues(Object.fromEntries((data?.ownValues ?? []).map((rating) => [rating.statementId, rating.value])));
    }, [own]);

    if (!data) {
        return <Loading />;
    }

    const rated = data.statements.filter((statement) => values[statement.id] !== undefined);
    const complete = data.requireAll ? rated.length === data.statements.length : rated.length > 0;

    const submit = async(e: React.FormEvent) => {
        e.preventDefault();
        try {
            await post(COMPONENT, `/pages/${page.id}/responses`, {
                values: rated.map((statement) => ({statementId: statement.id, value: values[statement.id]})),
            });
            setProblem('');
            addToast(s.submitted);
            refresh();
        } catch (error) {
            if (error instanceof ApiError && [409, 422].includes(error.status)) {
                setProblem(error.message);
            } else {
                displayError(error);
            }
        }
    };

    return (
        <div className="mootimeter-colcontent-preview mootimeter-width-m">
            <QuestionHeader page={page}>
                {problem && <Notification type="warning" icon="fa-exclamation" text={problem} />}
            </QuestionHeader>
            <form onSubmit={submit} className="mootimetertool-scale">
                {data.statements.map((statement) => (
                    <Slider
                        key={statement.id}
                        data={data}
                        statement={statement}
                        value={values[statement.id] ?? null}
                        disabled={!page.submissionOpen}
                        onChange={(value) => setValues((current) => ({...current, [statement.id]: value}))}
                    />
                ))}
                {page.submissionOpen && (
                    <>
                        {data.requireAll && !complete && <p className="text-body-secondary">{s.allstatementsrequired}</p>}
                        <button type="submit" className="mootimeter-btn mootimeter-btn-full" disabled={!complete}>
                            {s.submit}
                        </button>
                    </>
                )}
            </form>
        </div>
    );
}
