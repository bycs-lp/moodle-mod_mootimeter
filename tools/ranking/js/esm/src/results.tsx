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
 * Results of the ranking tool: the ranking of the group by average place or score and, with a correct order, how often
 * it was hit.
 *
 * @module     mootimetertool_ranking/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {FormattedHtml, Loading} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, type RankingResults} from './types';

/**
 * The statements ordered by their average place, with a bar for the place.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function ResultsView({page, settingsVersion, answersVersion}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, [
        'resultsnotpublished', 'averageposition', 'correctposition', 'correctcount', 'fullycorrect', 'responses', 'noitems',
        'score', 'upvotes', 'downvotes',
    ]);
    const results = useResource<RankingResults>(COMPONENT, `/pages/${page.id}/results`, [settingsVersion, answersVersion]);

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

    const count = results.items.length;
    const scores = results.items.map((item) => Math.abs(item.score ?? 0));
    const maxscore = Math.max(1, ...scores);
    // Sorted: the first place gets the full bar. Voted: the bar shows the score, negative ones in another colour.
    const width = (item: typeof results.items[number]) => (item.score === null
        ? Math.max(4, ((count - (item.averagePosition ?? count) + 1) / count) * 100)
        : Math.max(4, (Math.abs(item.score) / maxscore) * 100));
    const format = new Intl.NumberFormat(document.documentElement.lang || undefined, {maximumFractionDigits: 2});
    const fill = (template: string, values: Record<string, number | string>) =>
        Object.entries(values).reduce((text, [key, value]) => text.replace(`{$a->${key}}`, String(value)), template);

    return (
        <div className="mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto">
            <FormattedHtml tag="h4" html={page.questionHtml} />
            <p data-region="summary">
                {s.responses.replace('{$a}', String(results.responses))}
                {results.fullyCorrect !== null
                    && ` · ${fill(s.fullycorrect, {count: results.fullyCorrect, total: results.responses})}`}
            </p>
            {!count && <p>{s.noitems}</p>}
            <ol className="mootimetertool-ranking-list mootimetertool-ranking-results list-unstyled" data-region="results">
                {results.items.map((item, index) => (
                    <li key={item.id} className="mootimetertool-ranking-entry">
                        <span className="mootimetertool-ranking-place" aria-hidden="true">{index + 1}</span>
                        <span className="mootimetertool-ranking-text">
                            <FormattedHtml html={item.textHtml} />
                            {(item.averagePosition !== null || item.score !== null) && (
                                <span
                                    className={(item.score ?? 0) < 0
                                        ? 'mootimetertool-ranking-bar mootimetertool-ranking-negative'
                                        : 'mootimetertool-ranking-bar'}
                                    style={{width: `${width(item)}%`}}
                                    aria-hidden="true"
                                />
                            )}
                            <span className="small d-block">
                                {item.score !== null && (
                                    <>
                                        {s.score}: <strong>{item.score}</strong>
                                        {` · ${s.upvotes}: ${item.up} · ${s.downvotes}: ${item.down}`}
                                    </>
                                )}
                                {item.score === null && (
                                    <>
                                        {s.averageposition}: {item.averagePosition === null
                                            ? '–'
                                            : format.format(item.averagePosition)}
                                    </>
                                )}
                                {item.correctPosition !== null && (
                                    <> · {s.correctposition}: {item.correctPosition}
                                        {' · '}{fill(s.correctcount, {count: item.correctCount ?? 0, total: item.count})}</>
                                )}
                            </span>
                        </span>
                    </li>
                ))}
            </ol>
        </div>
    );
}
