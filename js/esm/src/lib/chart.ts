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

type ChartModule = {
    new (canvas: HTMLCanvasElement, config: ChartConfig): ChartInstance;
    defaults: {font: {size: number}};
};

// Chart.js is loaded as AMD module without type declarations.
const Chart = await requireAsync<ChartModule>('core/chartjs');
Chart.defaults.font.size = 25;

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
            current.options = config.options;
            current.update('none');
            return;
        }
        current?.destroy();
        chart.current = new Chart(canvas.current, config);
    }, [key]);

    useEffect(() => () => chart.current?.destroy(), []);
}
