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
 * Projection of the Q&A wall: the most voted open questions in large cards.
 *
 * @module     mootimetertool_qanda/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {FormattedHtml, Loading} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import QuestionCard, {AnsweredSeparator, startsAnswered} from './card';
import {COMPONENT, type QandaResults} from './types';

/**
 * The top questions, updated live.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function ResultsView(props: ToolViewProps): React.JSX.Element {
    const {page, isModerator, settingsVersion, answersVersion, refresh} = props;
    const s = useStrings(COMPONENT, ['noquestions', 'resultsnotpublished']);
    const results = useResource<QandaResults>(COMPONENT, `/pages/${page.id}/results`, [settingsVersion, answersVersion]);

    if (!results) {
        return <Loading />;
    }
    if (!results.available) {
        return (
            <div className="mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-vertical-align">
                {s.resultsnotpublished}
            </div>
        );
    }

    return (
        <div className="mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto">
            <FormattedHtml tag="h4" html={page.questionHtml} />
            {!results.questions.length && <p className="text-body-secondary">{s.noquestions}</p>}
            <ol className="mootimetertool-qanda-list list-unstyled" data-region="results">
                {results.questions.map((question, index) => (
                    <React.Fragment key={question.id}>
                        {startsAnswered(results.questions, index) && <AnsweredSeparator />}
                        <QuestionCard pageId={page.id} question={question} isModerator={isModerator} onChanged={refresh} large />
                    </React.Fragment>
                ))}
            </ol>
        </div>
    );
}
