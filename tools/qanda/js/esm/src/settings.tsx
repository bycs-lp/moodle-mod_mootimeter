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
 * Settings of the Q&A wall tool.
 *
 * @module     mootimetertool_qanda/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {patch} from '@moodle/lms/mod_mootimeter/lib/api';
import {AnonymousModeSetting, CheckboxSetting, Loading, NumberSetting} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, type QandaData} from './types';

/**
 * Limits of votes and questions and the anonymous mode.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Settings({page, settingsVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['votesperuser', 'votesperquestion', 'allowownvotes', 'questionsperuser', 'maxlength']);
    const c = useStrings('core', ['settings']);
    const data = useResource<QandaData>(COMPONENT, `/pages/${page.id}`, [settingsVersion]);

    if (!data) {
        return <Loading />;
    }

    const save = (body: Record<string, unknown>) => patch(COMPONENT, `/pages/${page.id}`, body).then(refresh);

    return (
        <>
            <p className="text-bold">{c.settings}</p>
            <NumberSetting value={data.votesPerUser} label={s.votesperuser} onSave={(votesPerUser) => save({votesPerUser})} />
            <NumberSetting
                value={data.votesPerQuestion}
                min={1}
                max={10}
                label={s.votesperquestion}
                onSave={(votesPerQuestion) => save({votesPerQuestion})}
            />
            <CheckboxSetting value={data.allowOwnVotes} label={s.allowownvotes} onSave={(allowOwnVotes) => save({allowOwnVotes})} />
            <NumberSetting
                value={data.questionsPerUser}
                label={s.questionsperuser}
                onSave={(questionsPerUser) => save({questionsPerUser})}
            />
            <NumberSetting
                value={data.maxLength}
                min={1}
                max={1000}
                label={s.maxlength}
                onSave={(maxLength) => save({maxLength})}
            />
            <AnonymousModeSetting page={page} onStored={refresh} />
        </>
    );
}
