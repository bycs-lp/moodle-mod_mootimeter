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
 * Settings of the ranking tool, in the order a teacher decides: method, source, limits, correct order and phase.
 *
 * The statements themselves are managed on the page, the list can get long with suggestions of participants.
 *
 * @module     mootimetertool_ranking/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {patch} from '@moodle/lms/mod_mootimeter/lib/api';
import {
    AnonymousModeSetting, CheckboxSetting, Choice, Loading, Notification, NumberSetting,
} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {displayError} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {PhaseButton} from './phase';
import {COMPONENT, fill, type RankingData} from './types';

type RadioProps = {
    legend: string;
    name: string;
    value: string;
    options: {value: string; label: string}[];
    disabled: boolean;
    onChange: (value: string) => void;
};

/**
 * Group of radio buttons.
 *
 * @param {RadioProps} props
 * @returns {React.JSX.Element}
 */
function Radios({legend, name, value, options, disabled, onChange}: RadioProps): React.JSX.Element {
    return (
        <fieldset className="mb-3" disabled={disabled}>
            <legend className="fs-6">{legend}</legend>
            {options.map((option) => (
                <Choice
                    key={option.value}
                    type="radio"
                    name={name}
                    checked={value === option.value}
                    label={option.label}
                    disabled={disabled}
                    onChange={() => onChange(option.value)}
                />
            ))}
        </fieldset>
    );
}

/**
 * The settings of a ranking page.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Settings({page, settingsVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, [
        'method', 'method_order', 'method_votes', 'source', 'source_teacher', 'source_participants', 'itemcount',
        'itemsperuser', 'upvotesperuser', 'downvotesperuser', 'showscores', 'hascorrectorder', 'correctorder_help',
        'itemslocked', 'phase', 'allowownvotes',
    ]);
    const c = useStrings('core', ['settings']);
    const data = useResource<RankingData>(COMPONENT, `/pages/${page.id}`, [settingsVersion]);

    if (!data) {
        return <Loading />;
    }

    const save = (body: Record<string, unknown>) => patch(COMPONENT, `/pages/${page.id}`, body).then(refresh);
    const locked = page.hasAnswers;
    const participants = data.source === 'participants';

    return (
        <>
            <p className="text-bold">{c.settings}</p>
            {locked && <Notification type="info" icon="fa-lock" text={s.itemslocked} />}
            <Radios
                legend={s.method}
                name={`mootimetertool-ranking-method-${page.id}`}
                value={data.method}
                options={[{value: 'order', label: s.method_order}, {value: 'votes', label: s.method_votes}]}
                disabled={locked}
                onChange={(method) => save({method}).catch(displayError)}
            />
            <Radios
                legend={s.source}
                name={`mootimetertool-ranking-source-${page.id}`}
                value={data.source}
                options={[{value: 'teacher', label: s.source_teacher}, {value: 'participants', label: s.source_participants}]}
                disabled={locked}
                onChange={(source) => save({source}).catch(displayError)}
            />
            <p className="small" data-region="itemcount">{fill(s.itemcount, data.items.length)}</p>

            {participants && (
                <NumberSetting value={data.itemsPerUser} label={s.itemsperuser} onSave={(itemsPerUser) => save({itemsPerUser})} />
            )}
            {data.method === 'votes' ? (
                <>
                    <NumberSetting
                        value={data.upvotesPerUser}
                        label={s.upvotesperuser}
                        onSave={(upvotesPerUser) => save({upvotesPerUser})}
                    />
                    <NumberSetting
                        value={data.downvotesPerUser}
                        label={s.downvotesperuser}
                        onSave={(downvotesPerUser) => save({downvotesPerUser})}
                    />
                    <CheckboxSetting value={data.showScores} label={s.showscores} onSave={(showScores) => save({showScores})} />
                    {participants && (
                        <CheckboxSetting
                            value={data.allowOwnVotes}
                            label={s.allowownvotes}
                            onSave={(allowOwnVotes) => save({allowOwnVotes})}
                        />
                    )}
                </>
            ) : (
                <CheckboxSetting
                    value={data.useCorrectOrder}
                    label={`${s.hascorrectorder}. ${s.correctorder_help}`}
                    onSave={(useCorrectOrder) => save({useCorrectOrder})}
                />
            )}

            {participants && (
                <div className="mt-2 mb-3">
                    <p className="text-bold mb-1">{s.phase}</p>
                    <PhaseButton page={page} data={data} refresh={refresh} />
                </div>
            )}

            <AnonymousModeSetting page={page} onStored={refresh} />
        </>
    );
}
