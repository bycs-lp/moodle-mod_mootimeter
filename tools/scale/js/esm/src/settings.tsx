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
 * Settings of the scale tool.
 *
 * @module     mootimetertool_scale/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {etagOf, patch, put} from '@moodle/lms/mod_mootimeter/lib/api';
import {
    AnonymousModeSetting, CheckboxSetting, IconTextButton, Loading, Notification, NumberSetting, TextSetting, TransparentButton,
} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {confirmDelete, displayError} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, MAX_LENGTH, type ScaleData} from './types';

type Item = {id?: number; text: string};

/**
 * Range, labels, statements and anonymous mode.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Settings({page, settingsVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, [
        'scalemin', 'scalemax', 'scalelocked', 'labelmin', 'labelmid', 'labelmax', 'requireall', 'statements', 'statement',
        'statement_placeholder', 'addstatement', 'deletestatement',
    ]);
    const c = useStrings('core', ['settings', 'delete', 'moveup', 'movedown']);
    const data = useResource<ScaleData>(COMPONENT, `/pages/${page.id}`, [settingsVersion]);

    if (!data) {
        return <Loading />;
    }

    const save = (body: Record<string, unknown>) => patch(COMPONENT, `/pages/${page.id}`, body).then(refresh);
    const items: Item[] = data.statements.map(({id, text}) => ({id, text}));
    // The list is replaced as a whole: the change is based on the loaded list and fails if the list is outdated.
    const etag = etagOf(data);
    const saveStatements = (changed: Item[], draftEtag = etag) =>
        put(COMPONENT, `/pages/${page.id}/statements`, {items: changed}, {ifMatch: draftEtag}).then(refresh);
    const move = (index: number, offset: number) => {
        const changed = [...items];
        [changed[index], changed[index + offset]] = [changed[index + offset], changed[index]];
        saveStatements(changed).catch(displayError);
    };
    const addStatement = () => {
        saveStatements([...items, {text: ''}]).catch(displayError);
    };
    const removeStatement = async(index: number) => {
        // Removing a statement deletes its ratings.
        if (!page.hasAnswers || await confirmDelete(s.statement, s.deletestatement)) {
            saveStatements(items.filter((_, i) => i !== index)).catch(displayError);
        }
    };

    return (
        <>
            <p className="text-bold">{c.settings}</p>
            {page.hasAnswers ? (
                <Notification type="info" icon="fa-lock" text={`${s.scalelocked} (${data.min} – ${data.max})`} />
            ) : (
                <>
                    <NumberSetting value={data.min} min={-100} label={s.scalemin} onSave={(min) => save({min})} />
                    <NumberSetting value={data.max} min={-99} label={s.scalemax} onSave={(max) => save({max})} />
                </>
            )}
            {(['labelMin', 'labelMid', 'labelMax'] as const).map((key) => (
                <TextSetting
                    key={key}
                    value={data[key]}
                    label={s[key.toLowerCase()]}
                    placeholder={s[key.toLowerCase()]}
                    maxLength={MAX_LENGTH}
                    onSave={(value) => save({[key]: value})}
                />
            ))}
            <CheckboxSetting value={data.requireAll} label={s.requireall} onSave={(requireAll) => save({requireAll})} />

            <p className="text-bold mt-3">{s.statements}</p>
            <ol className="mootimetertool-scale-statementlist list-unstyled">
                {items.map((item, index) => (
                    <li key={item.id} className="d-flex align-items-center">
                        <TextSetting
                            value={item.text}
                            label={`${s.statement} ${index + 1}`}
                            placeholder={s.statement_placeholder}
                            maxLength={MAX_LENGTH}
                            etag={etag}
                            onSave={(text, draftEtag) => saveStatements(
                                items.map((other, i) => (i === index ? {...other, text} : other)),
                                draftEtag,
                            )}
                        />
                        {index > 0 && <TransparentButton icon="fa-arrow-up" title={c.moveup} onClick={() => move(index, -1)} />}
                        {index < items.length - 1 && (
                            <TransparentButton icon="fa-arrow-down" title={c.movedown} onClick={() => move(index, 1)} />
                        )}
                        {items.length > 1 && (
                            <TransparentButton icon="fa-trash" title={`${c.delete}: ${s.statement} ${index + 1}`}
                                onClick={() => removeStatement(index)} />
                        )}
                    </li>
                ))}
            </ol>
            <IconTextButton icon="fa-plus" text={s.addstatement} onClick={addStatement} className="mb-3" />

            <AnonymousModeSetting page={page} onStored={refresh} />
        </>
    );
}
