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
 * Switching the phase of a ranking page with statements of the participants: a toggle on the page, a button in the
 * settings.
 *
 * @module     mootimetertool_ranking/phase
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {Switch} from '@moodlehq/design-system';
import {patch} from '@moodle/lms/mod_mootimeter/lib/api';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {displayError} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {PageInfo} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, type RankingData} from './types';

type PhaseProps = {
    page: PageInfo;
    data: RankingData;
    refresh: () => void;
};

/**
 * Whether the phase can be switched: back only without rankings, forward only with two statements.
 *
 * @param {PhaseProps} props
 * @returns {boolean}
 */
const canSwitch = ({page, data}: PhaseProps): boolean =>
    !page.hasAnswers && (data.phase === 'rank' || data.items.length > 1);

/**
 * Switch the phase.
 *
 * @param {PhaseProps} props
 */
const switchPhase = ({page, data, refresh}: PhaseProps): void => {
    patch(COMPONENT, `/pages/${page.id}`, {phase: data.phase === 'collect' ? 'rank' : 'collect'})
        .then(refresh)
        .catch(displayError);
};

/**
 * Toggle between collecting and ranking, shown to moderators above the content of the page.
 *
 * @param {PhaseProps} props
 * @returns {React.JSX.Element|null}
 */
export function PhaseToggle(props: PhaseProps): React.JSX.Element | null {
    const s = useStrings(COMPONENT, ['phasetoggle', 'phasetoggle_collect', 'phasetoggle_rank']);
    if (props.data.source !== 'participants') {
        return null;
    }
    const ranking = props.data.phase === 'rank';
    return (
        <div className="mootimetertool-ranking-phasetoggle" data-region="phasetoggle">
            <span className={ranking ? '' : 'active'} aria-hidden="true">{s.phasetoggle_collect}</span>
            <Switch
                label={s.phasetoggle}
                hideLabel
                checked={ranking}
                disabled={!canSwitch(props)}
                onChange={() => switchPhase(props)}
            />
            <span className={ranking ? 'active' : ''} aria-hidden="true">{s.phasetoggle_rank}</span>
        </div>
    );
}

/**
 * The phase with a button to switch it, shown in the settings.
 *
 * @param {PhaseProps} props
 * @returns {React.JSX.Element}
 */
export function PhaseButton(props: PhaseProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['phase_collect', 'phase_rank', 'startranking', 'startcollecting']);
    const collecting = props.data.phase === 'collect';
    return (
        <div data-region="phase">
            <p className="mb-2">{collecting ? s.phase_collect : s.phase_rank}</p>
            {!props.page.hasAnswers && (
                <button
                    type="button"
                    className="mootimeter-btn mootimeter-btn-full"
                    disabled={!canSwitch(props)}
                    onClick={() => switchPhase(props)}
                >
                    {collecting ? s.startranking : s.startcollecting}
                </button>
            )}
        </div>
    );
}
