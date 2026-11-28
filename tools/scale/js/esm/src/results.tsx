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
 * Results of the scale tool: histogram, mean and median per statement and the means of all statements.
 *
 * @module     mootimetertool_scale/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useRef, useState} from 'react';
import {type ChartConfig, useChart} from '@moodle/lms/mod_mootimeter/lib/chart';
import {Loading} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, scaleValues, type ScaleResults, type StatementResult} from './types';

const COLOR = '#D33F01';

type ChartProps = {
    config: ChartConfig | null;
    label: string;
    fallback: React.ReactNode;
    className: string;
};

/**
 * Canvas with a chart and an accessible fallback.
 *
 * @param {ChartProps} props
 * @returns {React.JSX.Element}
 */
function Chart({config, label, fallback, className}: ChartProps): React.JSX.Element {
    const canvas = useRef<HTMLCanvasElement>(null);
    useChart(canvas, config);
    return (
        <div className={`position-relative w-100 ${className}`}>
            <canvas ref={canvas} role="img" aria-label={label}>{fallback}</canvas>
        </div>
    );
}

type StatisticsProps = {
    statement: StatementResult;
};

/**
 * Mean, median and number of ratings of a statement.
 *
 * @param {StatisticsProps} props
 * @returns {React.JSX.Element}
 */
function Statistics({statement}: StatisticsProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['mean', 'median']);
    const format = new Intl.NumberFormat(document.documentElement.lang || undefined, {maximumFractionDigits: 2});
    const show = (value: number | null) => (value === null ? '–' : format.format(value));
    return (
        <p className="mootimetertool-scale-statistics" data-region="statistics">
            <span>{s.mean}: <strong>{show(statement.mean)}</strong></span>
            <span>{s.median}: <strong>{show(statement.median)}</strong></span>
            <span>n = <strong>{statement.count}</strong></span>
        </p>
    );
}

/**
 * Histogram of the selected statement and, with several statements, the means of all statements.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function ResultsView({page, settingsVersion, answersVersion}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['means', 'rating', 'statement', 'resultsnotpublished']);
    const results = useResource<ScaleResults>(COMPONENT, `/pages/${page.id}/results`, [settingsVersion, answersVersion]);
    const [selected, setSelected] = useState(0);

    const question = new DOMParser().parseFromString(page.questionHtml, 'text/html').body.textContent ?? '';
    const statements = results?.available ? results.statements : [];
    const current = statements[Math.min(selected, statements.length - 1)] ?? null;
    const labelof = (statement: StatementResult, index: number) => statement.label || question || `${s.statement} ${index + 1}`;
    const values = results ? scaleValues(results.min, results.max).map(String) : [];

    const histogram: ChartConfig | null = current ? {
        type: 'bar',
        data: {labels: values, datasets: [{label: s.rating, data: current.counts, backgroundColor: COLOR, borderRadius: 8}]},
        options: {maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {y: {ticks: {stepSize: 1}}}},
    } : null;
    const means: ChartConfig | null = statements.length > 1 && results ? {
        type: 'bar',
        data: {
            labels: statements.map(labelof),
            datasets: [{
                label: s.means,
                data: statements.map((statement) => statement.mean),
                backgroundColor: COLOR,
                borderRadius: 8,
            }],
        },
        options: {
            indexAxis: 'y',
            maintainAspectRatio: false,
            plugins: {legend: {display: false}},
            scales: {x: {min: results.min, max: results.max, ticks: {stepSize: 1}}},
        },
    } : null;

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
        <div
            className="mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto
                mootimetertool-scale-results"
        >
            {means && (
                <section>
                    <h5>{s.means}</h5>
                    <Chart
                        config={means}
                        label={s.means}
                        className="mootimetertool-scale-means"
                        fallback={<ul>{statements.map((st, i) => <li key={st.id}>{labelof(st, i)}: {st.mean ?? '–'}</li>)}</ul>}
                    />
                </section>
            )}
            {statements.length > 1 && (
                <div className="nav nav-pills my-3" role="tablist">
                    {statements.map((statement, index) => (
                        <button
                            key={statement.id}
                            type="button"
                            role="tab"
                            className={`nav-link${current?.id === statement.id ? ' active' : ''}`}
                            aria-selected={current?.id === statement.id}
                            onClick={() => setSelected(index)}
                        >
                            {labelof(statement, index)}
                        </button>
                    ))}
                </div>
            )}
            {current && (
                <section>
                    <Statistics statement={current} />
                    <Chart
                        config={histogram}
                        label={`${s.rating}: ${labelof(current, statements.indexOf(current))}`}
                        className="mootimetertool-scale-histogram"
                        fallback={<ul>{values.map((v, i) => <li key={v}>{v}: {current.counts[i]}</li>)}</ul>}
                    />
                </section>
            )}
        </div>
    );
}
