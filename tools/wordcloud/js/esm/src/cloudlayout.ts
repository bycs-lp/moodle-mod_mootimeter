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
 * Word cloud layout.
 *
 * TypeScript port of the layout of d3-cloud 1.2.9 (https://github.com/jasondavies/d3-cloud), see thirdpartylibs.xml.
 * Copyright (c) 2013, Jason Davies, https://www.jasondavies.com/. Released under the BSD 3-Clause license.
 * The algorithm is due to Jonathan Feinberg, https://s3.amazonaws.com/static.mrfeinberg.com/bv_ch03.pdf.
 *
 * @module     mootimetertool_wordcloud/cloudlayout
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable no-bitwise -- The layout detects collisions with bit masks. */

const RADIANS = Math.PI / 180;
const CW = 1 << 11 >> 5;
const CH = 1 << 11;

/** A word to place. */
export type CloudWord = {
    text: string;
    size: number;
    rotate: number;
};

/** A placed word, the position is relative to the centre of the cloud. */
export type PlacedWord<T extends CloudWord> = T & {
    x: number;
    y: number;
};

type Tag<T extends CloudWord> = T & {
    x: number;
    y: number;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    width: number;
    height: number;
    xoff: number;
    yoff: number;
    padding: number;
    hasText: boolean;
    sprite: number[] | null;
};

type Bounds = [{x: number; y: number}, {x: number; y: number}];

type Context = {context: CanvasRenderingContext2D; ratio: number};

/** Options of the layout. */
export type LayoutOptions = {
    width: number;
    height: number;
    font: string;
    padding: number;
};

/**
 * Create the canvas context the sprites are drawn on.
 *
 * @returns The context and the pixel ratio.
 */
function getContext(): Context {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', {willReadFrequently: true}) as CanvasRenderingContext2D;
    canvas.width = canvas.height = 1;
    const ratio = Math.sqrt(context.getImageData(0, 0, 1, 1).data.length >> 2);
    canvas.width = (CW << 5) / ratio;
    canvas.height = CH / ratio;
    context.fillStyle = context.strokeStyle = 'red';
    return {context, ratio};
}

/**
 * Draw the words starting at index di and store their monochrome sprite bitmaps.
 *
 * @param contextandratio
 * @param data all words
 * @param di index of the first word without sprite
 * @param font
 */
function cloudSprite<T extends CloudWord>(contextandratio: Context, data: Tag<T>[], di: number, font: string): void {
    if (data[di].sprite) {
        return;
    }
    const {context: c, ratio} = contextandratio;
    c.clearRect(0, 0, (CW << 5) / ratio, CH / ratio);
    let x = 0;
    let y = 0;
    let maxh = 0;
    const n = data.length;
    --di;
    while (++di < n) {
        const d = data[di];
        c.save();
        c.font = `normal normal ${~~((d.size + 1) / ratio)}px ${font}`;
        const metrics = c.measureText(d.text);
        const anchor = -Math.floor(metrics.width / 2);
        let w = (metrics.width + 1) * ratio;
        let h = d.size << 1;
        if (d.rotate) {
            const sr = Math.sin(d.rotate * RADIANS);
            const cr = Math.cos(d.rotate * RADIANS);
            const wcr = w * cr;
            const wsr = w * sr;
            const hcr = h * cr;
            const hsr = h * sr;
            w = (Math.max(Math.abs(wcr + hsr), Math.abs(wcr - hsr)) + 0x1f) >> 5 << 5;
            h = ~~Math.max(Math.abs(wsr + hcr), Math.abs(wsr - hcr));
        } else {
            w = (w + 0x1f) >> 5 << 5;
        }
        if (h > maxh) {
            maxh = h;
        }
        if (x + w >= (CW << 5)) {
            x = 0;
            y += maxh;
            maxh = 0;
        }
        if (y + h >= CH) {
            break;
        }
        c.translate((x + (w >> 1)) / ratio, (y + (h >> 1)) / ratio);
        if (d.rotate) {
            c.rotate(d.rotate * RADIANS);
        }
        c.fillText(d.text, anchor, 0);
        if (d.padding) {
            c.lineWidth = 2 * d.padding;
            c.strokeText(d.text, anchor, 0);
        }
        c.restore();
        d.width = w;
        d.height = h;
        d.xoff = x;
        d.yoff = y;
        d.x1 = w >> 1;
        d.y1 = h >> 1;
        d.x0 = -d.x1;
        d.y0 = -d.y1;
        d.hasText = true;
        x += w;
    }
    const pixels = c.getImageData(0, 0, (CW << 5) / ratio, CH / ratio).data;
    const sprite: number[] = [];
    while (--di >= 0) {
        const d = data[di];
        if (!d.hasText) {
            continue;
        }
        const w = d.width;
        const w32 = w >> 5;
        let h = d.y1 - d.y0;
        for (let i = 0; i < h * w32; i++) {
            sprite[i] = 0;
        }
        x = d.xoff;
        y = d.yoff;
        let seen = 0;
        let seenrow = -1;
        for (let j = 0; j < h; j++) {
            for (let i = 0; i < w; i++) {
                const k = w32 * j + (i >> 5);
                const m = pixels[((y + j) * (CW << 5) + (x + i)) << 2] ? 1 << (31 - (i % 32)) : 0;
                sprite[k] |= m;
                seen |= m;
            }
            if (seen) {
                seenrow = j;
            } else {
                d.y0++;
                h--;
                j--;
                y++;
            }
        }
        d.y1 = d.y0 + seenrow;
        d.sprite = sprite.slice(0, (d.y1 - d.y0) * w32);
    }
}

/**
 * Whether the sprite of a tag collides with the words already on the board.
 *
 * @param tag
 * @param board
 * @param sw width of the board
 * @returns Whether it collides.
 */
function cloudCollide<T extends CloudWord>(tag: Tag<T>, board: Int32Array, sw: number): boolean {
    sw >>= 5;
    const sprite = tag.sprite as number[];
    const w = tag.width >> 5;
    const lx = tag.x - (w << 4);
    const sx = lx & 0x7f;
    const msx = 32 - sx;
    const h = tag.y1 - tag.y0;
    let x = (tag.y + tag.y0) * sw + (lx >> 5);
    for (let j = 0; j < h; j++) {
        let last = 0;
        for (let i = 0; i <= w; i++) {
            if (((last << msx) | (i < w ? (last = sprite[j * w + i]) >>> sx : 0)) & board[x + i]) {
                return true;
            }
        }
        x += sw;
    }
    return false;
}

/**
 * Extend the bounds of the placed words by a tag.
 *
 * @param bounds
 * @param d
 */
function cloudBounds<T extends CloudWord>(bounds: Bounds, d: Tag<T>): void {
    const [b0, b1] = bounds;
    b0.x = Math.min(b0.x, d.x + d.x0);
    b0.y = Math.min(b0.y, d.y + d.y0);
    b1.x = Math.max(b1.x, d.x + d.x1);
    b1.y = Math.max(b1.y, d.y + d.y1);
}

/**
 * Whether a tag overlaps the bounds.
 *
 * @param a
 * @param b
 * @returns Whether they overlap.
 */
function collideRects<T extends CloudWord>(a: Tag<T>, b: Bounds): boolean {
    return a.x + a.x1 > b[0].x && a.x + a.x0 < b[1].x && a.y + a.y1 > b[0].y && a.y + a.y0 < b[1].y;
}

/**
 * Get a pseudo-random number generator seeded by a text, so a word gets the same random values in every layout.
 *
 * @param text
 * @returns Function returning numbers between 0 (inclusive) and 1 (exclusive).
 */
export function seededRandom(text: string): () => number {
    // FNV-1a hash of the text as seed of the mulberry32 generator.
    let seed = 2166136261;
    for (let i = 0; i < text.length; i++) {
        seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
    }
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Archimedean spiral the words move along until they find a free place.
 *
 * @param width
 * @param height
 * @returns The spiral.
 */
function archimedeanSpiral(width: number, height: number): (t: number) => [number, number] {
    const e = width / height;
    return (t: number) => {
        t *= 0.1;
        return [e * t * Math.cos(t), t * Math.sin(t)];
    };
}

/**
 * Lay out words without overlaps. Words that do not fit are left out.
 *
 * The layout runs in time slices so that the browser stays responsive.
 *
 * @param words
 * @param options
 * @returns The promise of the placed words and a function to stop the layout.
 */
export function layoutCloud<T extends CloudWord>(
    words: T[],
    {width, height, font, padding}: LayoutOptions,
): {promise: Promise<PlacedWord<T>[]>; stop: () => void} {
    let timer: number | undefined;
    const state = {stopped: false};
    const stop = () => {
        state.stopped = true;
        window.clearTimeout(timer);
    };

    const promise = new Promise<PlacedWord<T>[]>((resolve) => {
        const contextandratio = getContext();
        const board = new Int32Array((width >> 5) * height);
        const data: Tag<T>[] = words
            .map((word) => ({
                ...word,
                size: ~~word.size,
                padding,
                x: 0, y: 0, x0: 0, y0: 0, x1: 0, y1: 0, width: 0, height: 0, xoff: 0, yoff: 0,
                hasText: false,
                sprite: null,
            }))
            .sort((a, b) => b.size - a.size);
        const tags: PlacedWord<T>[] = [];
        let bounds: Bounds | null = null;
        let i = -1;

        const place = (tag: Tag<T>, random: () => number): boolean => {
            const startx = tag.x;
            const starty = tag.y;
            const maxdelta = Math.sqrt(width * width + height * height);
            const spiral = archimedeanSpiral(width, height);
            const dt = random() < 0.5 ? 1 : -1;
            let t = -dt;
            for (;;) {
                t += dt;
                const [sx, sy] = spiral(t);
                const dx = ~~sx;
                const dy = ~~sy;
                if (Math.min(Math.abs(dx), Math.abs(dy)) >= maxdelta) {
                    return false;
                }
                tag.x = startx + dx;
                tag.y = starty + dy;
                if (tag.x + tag.x0 < 0 || tag.y + tag.y0 < 0 || tag.x + tag.x1 > width || tag.y + tag.y1 > height) {
                    continue;
                }
                // Like d3-cloud, only places overlapping the bounds of the placed words keep the cloud compact.
                if ((bounds && !collideRects(tag, bounds)) || cloudCollide(tag, board, width)) {
                    continue;
                }
                const sprite = tag.sprite as number[];
                const w = tag.width >> 5;
                const sw = width >> 5;
                const lx = tag.x - (w << 4);
                const sxoff = lx & 0x7f;
                const msx = 32 - sxoff;
                const h = tag.y1 - tag.y0;
                let x = (tag.y + tag.y0) * sw + (lx >> 5);
                for (let j = 0; j < h; j++) {
                    let last = 0;
                    for (let k = 0; k <= w; k++) {
                        board[x + k] |= (last << msx) | (k < w ? (last = sprite[j * w + k]) >>> sxoff : 0);
                    }
                    x += sw;
                }
                return true;
            }
        };

        const step = () => {
            const start = Date.now();
            while (Date.now() - start < 50 && ++i < data.length && !state.stopped) {
                const d = data[i];
                // The random values depend on the word only, so a new answer does not shuffle the whole cloud.
                const random = seededRandom(d.text);
                d.x = (width * (random() + 0.5)) >> 1;
                d.y = (height * (random() + 0.5)) >> 1;
                cloudSprite(contextandratio, data, i, font);
                if (d.hasText && place(d, random)) {
                    if (bounds) {
                        cloudBounds(bounds, d);
                    } else {
                        bounds = [{x: d.x + d.x0, y: d.y + d.y0}, {x: d.x + d.x1, y: d.y + d.y1}];
                    }
                    tags.push({...d, sprite: null, x: d.x - (width >> 1), y: d.y - (height >> 1)} as unknown as PlacedWord<T>);
                }
            }
            if (state.stopped) {
                return;
            }
            if (i >= data.length) {
                resolve(tags);
            } else {
                timer = window.setTimeout(step, 0);
            }
        };
        step();
    });

    return {promise, stop};
}
