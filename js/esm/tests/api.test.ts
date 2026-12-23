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
 * Tests of the REST API client of mod_mootimeter.
 *
 * @module     mod_mootimeter/tests/api
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ApiError, etagOf, get, getPageEtag, patch, put, remove, request, STATUS_NO_RESPONSE} from '../src/lib/api';

jest.mock('@moodle/lms/core/config', () => ({
    __esModule: true,
    'default': {sesskey: 'sesskey', apibase: 'https://example.com/api'},
}));
jest.mock('@moodle/lms/core/pending', () => ({
    __esModule: true,
    'default': class {
        resolve(): void {
            // Nothing to resolve in tests.
        }
    },
}));

const respond = (status: number, body: unknown, headers: Record<string, string> = {}) => Promise.resolve({
    status,
    ok: status >= 200 && status < 300,
    statusText: 'Status',
    headers: new Headers(headers),
    text: () => Promise.resolve(JSON.stringify(body)),
} as unknown as Response);

describe('request', () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    it('rejects requests without network with the status of requests without response', async() => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')));

        const error = await get('mod_mootimeter', '/pages/1').catch((e) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(STATUS_NO_RESPONSE);
        expect(error.code).toBe('networkerror');
    });

    it('keeps the problem details of failed requests', async() => {
        global.fetch = jest.fn(() => respond(409, {detail: 'Closed', code: 'submissionclosed', details: []}));

        const error = await get('mod_mootimeter', '/pages/2').catch((e) => e);

        expect(error.status).toBe(409);
        expect(error.code).toBe('submissionclosed');
        expect(error.message).toBe('Closed');
    });

    it('sends the entity tag of the page with changes and keeps it after a conflict', async() => {
        const fetch = jest.fn()
            .mockReturnValueOnce(respond(200, {}, {ETag: '"5"'}))
            .mockReturnValueOnce(respond(412, {detail: 'Changed', code: 'pagechanged'}))
            .mockReturnValueOnce(respond(204, null));
        global.fetch = fetch;

        await get('mootimetertool_quiz', '/pages/3');
        await patch('mod_mootimeter', '/pages/3', {question: 'A'}).catch(() => null);
        await remove('mootimetertool_quiz', '/pages/3/options/7');

        expect(fetch.mock.calls[1][1].headers['If-Match']).toBe('"5"');
        // A retry after the conflict is still conditional until the page has been reloaded.
        expect(fetch.mock.calls[2][1].headers['If-Match']).toBe('"5"');
    });

    it('sends the changes of a page one after the other', async() => {
        const order: string[] = [];
        let releasefirst: () => void = () => undefined;
        global.fetch = jest.fn((url: string) => {
            order.push(`start ${url}`);
            if (url.endsWith('/first')) {
                return new Promise<Response>((resolve) => {
                    releasefirst = () => resolve(respond(204, null) as unknown as Response);
                }).then((response) => {
                    order.push('end first');
                    return response;
                });
            }
            return respond(204, null);
        }) as unknown as typeof fetch;

        const first = remove('mod_mootimeter', '/pages/8/first');
        const second = remove('mod_mootimeter', '/pages/8/second');
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(order).toHaveLength(1);
        releasefirst();
        await Promise.all([first, second]);

        expect(order).toEqual([
            'start https://example.com/api/rest/v2/mod_mootimeter/pages/8/first',
            'end first',
            'start https://example.com/api/rest/v2/mod_mootimeter/pages/8/second',
        ]);
    });

    it('sends the entity tag a draft is based on instead of the newest one', async() => {
        const fetch = jest.fn()
            .mockReturnValueOnce(respond(200, {}, {ETag: '"1"'}))
            .mockReturnValueOnce(respond(204, null, {ETag: '"2"'}))
            .mockReturnValueOnce(respond(412, {detail: 'Changed', code: 'pagechanged'}));
        global.fetch = fetch;

        const data = await get<object>('mootimetertool_scale', '/pages/9');
        const draft = etagOf(data);
        await put('mootimetertool_scale', '/pages/9/statements', {items: []}, {ifMatch: draft});
        await put('mootimetertool_scale', '/pages/9/statements', {items: []}, {ifMatch: draft}).catch(() => null);

        expect(fetch.mock.calls[2][1].headers['If-Match']).toBe('"1"');
        expect(getPageEtag(9)).toBe('"2"');
    });

    it('keeps the entity tag of a change when an older reload arrives later', async() => {
        let releaseget: () => void = () => undefined;
        const fetch = jest.fn((url: string, init: RequestInit) => {
            if (init.method === 'GET') {
                return new Promise<Response>((resolve) => {
                    releaseget = () => resolve(respond(200, {}, {ETag: '"1"'}) as unknown as Response);
                });
            }
            return respond(204, null, {ETag: '"2"'});
        });
        global.fetch = fetch as unknown as typeof global.fetch;

        const reload = get('mod_mootimeter', '/pages/11');
        await remove('mod_mootimeter', '/pages/11/options/1');
        releaseget();
        await reload;

        expect(getPageEtag(11)).toBe('"2"');
    });

    it('keeps the entity tag a focused draft field is based on during reloads', async() => {
        const fetch = jest.fn()
            .mockReturnValueOnce(respond(200, {}, {ETag: '"1"'}))
            .mockReturnValueOnce(respond(200, {}, {ETag: '"2"'}));
        global.fetch = fetch;
        const field = document.createElement('input');
        field.setAttribute('data-mootimeter-editing', '');
        document.body.append(field);

        await get('mod_mootimeter', '/pages/12');
        field.focus();
        await get('mod_mootimeter', '/pages/12');
        expect(getPageEtag(12)).toBe('"1"');
        field.blur();
        field.remove();
    });

    it('does not send changes aborted while waiting for the earlier changes of the page', async() => {
        const fetch = jest.fn((url: string, init: RequestInit) => (init.signal?.aborted
            ? Promise.reject(new DOMException('Aborted', 'AbortError'))
            : respond(204, null)));
        global.fetch = fetch as unknown as typeof global.fetch;
        const controller = new AbortController();

        const first = remove('mod_mootimeter', '/pages/10/first');
        const second = request('DELETE', 'mod_mootimeter', '/pages/10/second', undefined, {signal: controller.signal})
            .catch((e) => e);
        controller.abort();
        await first;
        const error = await second;

        expect(error).toBeInstanceOf(DOMException);
        expect(fetch.mock.calls[1][1].signal?.aborted).toBe(true);
    });

    it('aborts requests without response after the timeout', async() => {
        jest.useFakeTimers();
        global.fetch = jest.fn((url, init: RequestInit) => new Promise((resolve, reject) => {
            init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        })) as unknown as typeof fetch;

        const result = get('mod_mootimeter', '/pages/4', {timeout: 1000}).catch((e) => e);
        jest.advanceTimersByTime(1000);
        const error = await result;

        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(STATUS_NO_RESPONSE);
    });
});
