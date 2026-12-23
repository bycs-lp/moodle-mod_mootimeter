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
 * Client of the REST API of mod_mootimeter and the mootimetertool subplugins.
 *
 * core/fetch rejects failed requests with the status text only, this client exposes the RFC 9457 problem details.
 *
 * @module     mod_mootimeter/lib/api
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import config from '@moodle/lms/core/config';
import Pending from '@moodle/lms/core/pending';
import type {Collection} from './types';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Field level detail of a validation problem. */
export type ProblemDetail = {
    field: string;
    message: string;
};

/** A failed request, carrying the RFC 9457 problem details of the response. */
export class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details: ProblemDetail[];

    constructor(status: number, problem: Record<string, unknown> | null, fallback: string) {
        super(String(problem?.detail ?? problem?.message ?? fallback));
        this.name = 'ApiError';
        this.status = status;
        this.code = String(problem?.code ?? problem?.errorcode ?? '');
        this.details = Array.isArray(problem?.details) ? problem.details as ProblemDetail[] : [];
    }
}

/** Status of requests that did not get any response, e.g. without network or after the timeout. */
export const STATUS_NO_RESPONSE = 0;

/** Milliseconds after which a request without response is aborted. */
export const REQUEST_TIMEOUT = 20000;

/** Options of a request. */
export type RequestOptions = {
    // Aborts the request, e.g. when the result is not needed anymore.
    signal?: AbortSignal;
    // Milliseconds after which the request is aborted.
    timeout?: number;
    // Entity tag of the page the change is based on, e.g. the one of a draft held in a modal. Defaults to the last one.
    ifMatch?: string;
};

// The entity tags of the pages as last received, sent with changes so that the server rejects outdated changes.
const pageEtags = new Map<number, string>();

// Pages whose change has been rejected because somebody else changed them, they are reloaded.
const conflicted = new Set<number>();

/** Event dispatched on the document after a change has been rejected with 412, detail is the page id. */
export const PAGE_CHANGED_EVENT = 'mod_mootimeter:pagechanged';

// The last change of each page, changes of a page are sent one after the other so each carries the newest entity tag.
const pageWrites = new Map<number, Promise<unknown>>();

// Number of completed changes of each page: a reload started before a change must not restore the older entity tag.
const completedWrites = new Map<number, number>();

// The entity tag of each loaded resource of a page, drafts based on a resource send it with their change.
const resourceEtags = new WeakMap<object, string>();

/**
 * Whether the user is editing a field of the settings: entity tags of background reloads must not replace the one the
 * draft is based on, otherwise saving the draft would overwrite the change of somebody else without notice.
 *
 * @returns Whether an input field of the settings or another draft field (data-mootimeter-editing on the field itself,
 *          e.g. text settings on the page) has the focus, buttons do not hold a draft.
 */
const isEditing = (): boolean => {
    const field = document.activeElement;
    const input = field?.matches('input, textarea, select, [contenteditable="true"]');
    return Boolean(input && field?.closest('[data-mootimeter-editing]'));
};

/**
 * Get the id of the page a path of the REST API belongs to.
 *
 * @param path
 * @returns The page id, 0 if the path does not belong to a page.
 */
const pageIdOf = (path: string): number => Number(/^\/pages\/(\d+)(\/|\?|$)/.exec(path)?.[1] ?? 0);

/**
 * Forget the entity tag of a page, e.g. after it has been reloaded because somebody else changed it.
 *
 * @param pageId
 */
export const forgetPageEtag = (pageId: number): void => {
    pageEtags.delete(pageId);
};

/**
 * Get the entity tag of a page as last received, drafts keep it to send it with their change.
 *
 * @param pageId
 * @returns The entity tag, undefined if the page has not been loaded yet.
 */
export const getPageEtag = (pageId: number): string | undefined => pageEtags.get(pageId);

/**
 * Get the entity tag of the page a loaded resource belongs to, as sent together with the resource.
 *
 * A draft that replaces data of the resource as a whole sends it with its change, so the change is rejected if the
 * resource is outdated, also after another change of this user.
 *
 * @param resource A resource as returned by {@link get}.
 * @returns The entity tag, undefined for resources not belonging to a page.
 */
export const etagOf = (resource: object): string | undefined => resourceEtags.get(resource);

/**
 * Send a request to the REST API.
 *
 * State changing requests carry the session key, the API requires it for cookie authenticated requests. Changes of a
 * page carry the entity tag of the page as last loaded, so the server rejects changes based on an outdated page.
 * Requests without a response within the timeout and requests without network are rejected with an ApiError with the
 * status {@link STATUS_NO_RESPONSE}.
 *
 * @param method HTTP method.
 * @param component Frankenstyle component owning the resource.
 * @param path Path of the resource below the component.
 * @param body JSON body.
 * @param options Further options.
 * @returns The JSON response, undefined for 204 responses.
 */
export function request<T>(
    method: Method,
    component: string,
    path: string,
    body?: unknown,
    options: RequestOptions = {},
): Promise<T> {
    const pageid = pageIdOf(path);
    if (method === 'GET' || !pageid) {
        return send<T>(method, component, path, body, options);
    }
    const previous = pageWrites.get(pageid) ?? Promise.resolve();
    const result = previous.catch(() => undefined).then(() => send<T>(method, component, path, body, options));
    pageWrites.set(pageid, result);
    return result;
}

/**
 * Remember the entity tag of a page from a response and report conflicts.
 *
 * After a 412 the old entity tag is kept until the page has been reloaded, so a retry stays conditional. The reload
 * after the conflict takes the new one, also while the user keeps the focus in the field.
 *
 * @param pageid
 * @param method
 * @param response
 * @param writes Number of completed changes of the page when the request was sent.
 */
function trackEtag(pageid: number, method: Method, response: Response, writes: number): void {
    const etag = response.headers.get('ETag');
    if (method !== 'GET') {
        completedWrites.set(pageid, writes + 1);
    }
    // A reload sent before a change completed carries an older entity tag than the change.
    const outdated = method === 'GET' && (completedWrites.get(pageid) ?? 0) !== writes;
    if (etag && !outdated && (method !== 'GET' || !isEditing() || conflicted.has(pageid))) {
        pageEtags.set(pageid, etag);
        conflicted.delete(pageid);
    }
    if (response.status === 412) {
        conflicted.add(pageid);
        document.dispatchEvent(new CustomEvent(PAGE_CHANGED_EVENT, {detail: pageid}));
    }
}

/**
 * Remember the entity tag a resource has been sent with, see {@link etagOf}.
 *
 * @param data The resource.
 * @param response The response carrying the resource.
 */
function rememberEtag(data: unknown, response: Response): void {
    const etag = response.headers.get('ETag');
    if (etag && data && typeof data === 'object') {
        resourceEtags.set(data, etag);
    }
}

/**
 * Send a request to the REST API, see {@link request}.
 *
 * @param method
 * @param component
 * @param path
 * @param body
 * @param options
 * @returns The JSON response, undefined for 204 responses.
 */
async function send<T>(
    method: Method,
    component: string,
    path: string,
    body: unknown,
    options: RequestOptions,
): Promise<T> {
    const pageid = pageIdOf(path);
    const writes = completedWrites.get(pageid) ?? 0;
    const pending = new Pending(`${component}:${method} ${path}`);
    const controller = new AbortController();
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort);
    if (options.signal?.aborted) {
        // Aborted while waiting for the earlier changes of the page, the event has been dispatched already.
        abort();
    }
    const timer = window.setTimeout(abort, options.timeout ?? REQUEST_TIMEOUT);
    try {
        const headers: Record<string, string> = {'Accept': 'application/json, application/problem+json'};
        if (body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }
        if (method !== 'GET') {
            headers['X-Moodle-Sesskey'] = config.sesskey;
        }
        const ifmatch = options.ifMatch ?? pageEtags.get(pageid);
        if (method !== 'GET' && ifmatch) {
            headers['If-Match'] = ifmatch;
        }
        let response: Response;
        let text: string;
        try {
            response = await fetch(`${config.apibase}/rest/v2/${component}${path}`, {
                method,
                headers,
                credentials: 'same-origin',
                body: body === undefined ? undefined : JSON.stringify(body),
                signal: controller.signal,
            });
            // The body can stall after the headers arrived, the timeout applies to it as well.
            text = await response.text();
        } catch (error) {
            if (options.signal?.aborted) {
                throw error;
            }
            // Without network or after the timeout fetch rejects without any response.
            throw new ApiError(STATUS_NO_RESPONSE, {code: 'networkerror'}, String((error as Error)?.message ?? error));
        }
        if (pageid) {
            trackEtag(pageid, method, response, writes);
        }
        if (response.status === 204) {
            return undefined as T;
        }
        let data: unknown = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch {
            // Error pages of proxies are no JSON, the status describes the problem.
        }
        if (!response.ok) {
            throw new ApiError(response.status, data as Record<string, unknown> | null, response.statusText);
        }
        rememberEtag(data, response);
        return data as T;
    } finally {
        window.clearTimeout(timer);
        options.signal?.removeEventListener('abort', abort);
        pending.resolve();
    }
}

/**
 * Get a resource.
 *
 * @param component
 * @param path
 * @param options
 * @returns The resource.
 */
export const get = <T>(component: string, path: string, options: RequestOptions = {}): Promise<T> =>
    request<T>('GET', component, path, undefined, options);

/**
 * Get all items of a collection, page by page.
 *
 * @param component
 * @param path Path of the collection, optionally with query parameters.
 * @returns All items.
 */
export async function getAll<T>(component: string, path: string): Promise<T[]> {
    const separator = path.includes('?') ? '&' : '?';
    const items: T[] = [];
    for (let page = 1; ; page++) {
        const collection = await get<Collection<T>>(component, `${path}${separator}page=${page}&pagesize=100`);
        items.push(...collection.items);
        if (!collection.items.length || items.length >= collection.pagination.totalItems) {
            return items;
        }
    }
}

/**
 * Create a resource.
 *
 * @param component
 * @param path
 * @param body
 * @returns The created resource.
 */
export const post = <T>(component: string, path: string, body: unknown = {}): Promise<T> =>
    request<T>('POST', component, path, body);

/**
 * Replace a resource.
 *
 * @param component
 * @param path
 * @param body
 * @param options
 * @returns The new representation, if the API returns one.
 */
export const put = <T>(component: string, path: string, body: unknown, options: RequestOptions = {}): Promise<T> =>
    request<T>('PUT', component, path, body, options);

/**
 * Change a resource partially.
 *
 * @param component
 * @param path
 * @param body
 * @returns The changed resource.
 */
export const patch = <T>(component: string, path: string, body: unknown): Promise<T> =>
    request<T>('PATCH', component, path, body);

/**
 * Delete a resource.
 *
 * @param component
 * @param path
 * @returns Nothing.
 */
export const remove = (component: string, path: string): Promise<void> => request<void>('DELETE', component, path);
