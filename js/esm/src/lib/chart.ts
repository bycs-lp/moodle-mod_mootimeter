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
 * Charts drawn with the Chart.js of Moodle core, updated live without redrawing.
 *
 * @module     mod_mootimeter/lib/chart
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef, type RefObject} from 'react';
import {requireAsync} from '@moodle/lms/core/amd';

export type ChartConfig = {
    type: 'pie' | 'line' | 'bar';
    data: {labels: string[]; datasets: Record<string, unknown>[]};
    options: Record<string, unknown>;
};

/** The parts of a Chart.js chart that are used here. */
type ChartInstance = {
    canvas: HTMLCanvasElement;
    config: {type: string};
    data: ChartConfig['data'];
    options: ChartConfig['options'];
    update: (mode?: string) => void;
    destroy: () => void;
};

type ChartModule = new (canvas: HTMLCanvasElement, config: ChartConfig) => ChartInstance;

// Chart.js is loaded as AMD module without type declarations.
const Chart = await requireAsync<ChartModule>('core/chartjs');

// Size of the texts of the charts, large enough for projections.
const FONT_SIZE = 25;

/**
 * Set the size and the colour of the texts of one chart. The defaults of Chart.js are shared by all charts of the page,
 * other charts must keep theirs. The colour is the one of the text around the chart, so it follows the dark mode.
 *
 * @param config
 * @param canvas
 * @returns The configuration with the styles of the texts.
 */
const withTextStyle = (config: ChartConfig, canvas: HTMLCanvasElement): ChartConfig => {
    const font = {size: FONT_SIZE};
    const {color} = window.getComputedStyle(canvas);
    const options = config.options as {
        plugins?: Record<string, Record<string, unknown>>;
        scales?: Record<string, Record<string, unknown>>;
    };
    const plugins = options.plugins ?? {};
    const scales = Object.fromEntries(['x', 'y', ...Object.keys(options.scales ?? {})].map((axis) => {
        const scale = options.scales?.[axis] ?? {};
        return [axis, {...scale, ticks: {...(scale.ticks as Record<string, unknown> ?? {}), font, color}}];
    }));
    return {
        ...config,
        options: {
            ...config.options,
            ...(config.type === 'pie' ? {} : {scales}),
            plugins: {
                ...plugins,
                legend: {
                    ...plugins.legend,
                    labels: {...(plugins.legend?.labels as Record<string, unknown> ?? {}), font, color},
                },
                tooltip: {...plugins.tooltip, titleFont: font, bodyFont: font},
            },
        },
    };
};

/**
 * Draw a chart on a canvas. A changed configuration of the same type updates the chart without animation.
 *
 * @param canvas the canvas to draw on
 * @param config the chart, null to keep the canvas empty
 */
export function useChart(canvas: RefObject<HTMLCanvasElement | null>, config: ChartConfig | null): void {
    const chart = useRef<ChartInstance | null>(null);
    const key = JSON.stringify(config);

    useEffect(() => {
        if (!config || !canvas.current) {
            return;
        }
        const current = chart.current;
        if (current && current.canvas === canvas.current && current.config.type === config.type) {
            current.data = config.data;
            current.options = withTextStyle(config, canvas.current).options;
            current.update('none');
            return;
        }
        current?.destroy();
        chart.current = new Chart(canvas.current, withTextStyle(config, canvas.current));
    }, [key]);

    useEffect(() => () => chart.current?.destroy(), []);
}
