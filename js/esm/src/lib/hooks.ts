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
 * React hooks shared between mod_mootimeter and the mootimetertool subplugins.
 *
 * @module     mod_mootimeter/lib/hooks
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef, useState, type DependencyList, type RefObject} from 'react';
import {getStrings} from '@moodle/lms/core/stringUtils';
import {ApiError, get, STATUS_NO_RESPONSE} from './api';
import {displayError, errorMessage} from './moodle';
import type {Collection} from './types';

// Strings already loaded, keyed by component and identifier. Components mounted later get them without waiting.
const stringcache = new Map<string, string>();

/**
 * Load language strings of a component.
 *
 * Strings loaded before, also by other components, are available at once. Until the others are loaded, they are
 * empty; {@link preloadStrings} loads the strings of a view in advance.
 *
 * @param component
 * @param keys
 * @returns The strings keyed by their identifier.
 */
export function useStrings(component: string, keys: readonly string[]): Record<string, string> {
    const cached = () => Object.fromEntries(keys.flatMap((key) => {
        const value = stringcache.get(`${component}/${key}`);
        return value === undefined ? [] : [[key, value]];
    }));
    const [strings, setStrings] = useState<Record<string, string>>(cached);
    const keylist = keys.join(',');

    useEffect(() => {
        let active = true;
        if (keys.every((key) => stringcache.has(`${component}/${key}`))) {
            setStrings(cached());
            return undefined;
        }
        preloadStrings(component, keys)
            .then(() => active && setStrings(cached()))
            .catch(displayError);
        return () => {
            active = false;
        };
    }, [component, keylist]);

    return new Proxy(strings, {get: (target, key: string) => target[key] ?? ''});
}

/**
 * Load language strings in advance, e.g. before showing a view, so that no control is shown without its label.
 *
 * @param component
 * @param keys
 */
export async function preloadStrings(component: string, keys: readonly string[]): Promise<void> {
    const missing = keys.filter((key) => !stringcache.has(`${component}/${key}`));
    if (!missing.length) {
        return;
    }
    const values = await getStrings(missing.map((key) => ({key, component})));
    missing.forEach((key, index) => stringcache.set(`${component}/${key}`, values[index]));
}

// Requests in progress, keyed by component, path and dependencies. Components showing the same resource share them.
const inflight = new Map<string, Promise<unknown>>();

/**
 * Get a resource, sharing a request in progress for the same resource and version with other components.
 *
 * @param component
 * @param path
 * @param version identifies the version of the resource the caller needs
 * @returns The resource.
 */
export function getShared<T>(component: string, path: string, version: string): Promise<T> {
    const key = `${component}${path}#${version}`;
    let promise = inflight.get(key) as Promise<T> | undefined;
    if (!promise) {
        promise = get<T>(component, path).finally(() => inflight.delete(key));
        inflight.set(key, promise);
    }
    return promise;
}

/**
 * Get a resource of the REST API whenever one of the dependencies changes.
 *
 * Responses of outdated requests are ignored. Components requesting the same resource for the same dependencies at the
 * same time share one request. Hidden pages are reported by the app, not by each view.
 *
 * @param component
 * @param path
 * @param deps primitive values, e.g. the versions of the data
 * @returns The latest resource, null until the first response arrived.
 */
export function useResource<T>(component: string, path: string, deps: DependencyList): T | null {
    const [data, setData] = useState<T | null>(null);
    // The dependencies are compared by value, so the effect has a fixed list of dependencies.
    const version = JSON.stringify(deps);

    useEffect(() => {
        let active = true;
        getShared<T>(component, path, version)
            .then((resource) => active && setData(resource))
            .catch((error) => {
                if (active && !(error instanceof ApiError && error.code === 'pagelocked')) {
                    displayError(error);
                }
            });
        return () => {
            active = false;
        };
    }, [component, path, version]);

    return data;
}

/** A page of a collection with the means to switch the page. */
export type PagedCollection<T> = {
    items: T[];
    page: number;
    pageSize: number;
    totalPages: number;
    setPage: (page: number) => void;
};

/**
 * Get a page of a collection of the REST API whenever the page or one of the dependencies changes.
 *
 * @param component
 * @param path Path of the collection, optionally with query parameters.
 * @param deps
 * @returns The items of the current page, null until the first response arrived.
 */
export function useCollection<T>(component: string, path: string, deps: DependencyList): PagedCollection<T> | null {
    const [page, setPage] = useState(1);
    const separator = path.includes('?') ? '&' : '?';
    const collection = useResource<Collection<T>>(component, `${path}${separator}page=${page}`, deps);

    if (!collection) {
        return null;
    }
    const {pageSize, totalItems} = collection.pagination;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (page > totalPages) {
        // The last items of the last page have been deleted.
        setPage(totalPages);
    }
    return {items: collection.items, page, pageSize, totalPages, setPage};
}

// Number of attempts to reload a page whose countdown ended while the server still accepts answers.
const MAX_EXPIRY_ATTEMPTS = 5;

/**
 * Get the remaining seconds of a countdown, updated every quarter second.
 *
 * @param closesAt End of the countdown as ISO 8601 date and time, null without countdown.
 * @param offset Milliseconds the clock of the server is ahead of the local clock.
 * @param open Whether the server still accepted answers when the page was loaded.
 * @param onExpired Called when the countdown reaches zero, again every second as long as the submission stays open: a
 *     local clock slightly ahead of the server reaches the end before the server does.
 * @returns The remaining seconds, null without countdown.
 */
export function useCountdown(closesAt: string | null, offset: number, open: boolean, onExpired: () => void): number | null {
    const end = closesAt === null ? null : Date.parse(closesAt);
    const remainingAt = (): number | null =>
        (end === null ? null : Math.max(0, Math.ceil((end - Date.now() - offset) / 1000)));
    const [remaining, setRemaining] = useState<number | null>(remainingAt);
    const expired = useRef(onExpired);
    expired.current = onExpired;
    const stillOpen = useRef(open);
    stillOpen.current = open;

    useEffect(() => {
        setRemaining(remainingAt());
        if (end === null) {
            return undefined;
        }
        let attempts = 0;
        let nextAttempt = 0;
        const timer = window.setInterval(() => {
            const value = remainingAt();
            setRemaining(value);
            if (value !== 0) {
                return;
            }
            if (attempts > 0 && (!stillOpen.current || attempts >= MAX_EXPIRY_ATTEMPTS)) {
                window.clearInterval(timer);
            } else if (Date.now() >= nextAttempt) {
                attempts++;
                nextAttempt = Date.now() + 1000;
                expired.current();
            }
        }, 250);
        return () => window.clearInterval(timer);
    }, [end, offset]);

    return remaining;
}

/**
 * Move the focus to another element when a form that had the focus disappears, e.g. after the last allowed answer.
 *
 * @param shown Whether the form is shown.
 * @returns Reference of the element that gets the focus.
 */
export function useFocusFallback<T extends HTMLElement>(shown: boolean): RefObject<T | null> {
    const target = useRef<T>(null);
    const before = useRef(shown);

    useEffect(() => {
        // Browsers move the focus of a removed element to the body.
        if (before.current && !shown && document.activeElement === document.body) {
            target.current?.focus({preventScroll: true});
        }
        before.current = shown;
    }, [shown]);

    return target;
}

/** State of a submission of the current user, see {@link useSubmission}. */
export type Submission = {
    // Whether the submission is being sent.
    busy: boolean;
    // Message of the last rejected submission, empty if there is none.
    problem: string;
    setProblem: (problem: string) => void;
    // Send the submission unless one is being sent, resolves to whether it succeeded.
    run: (send: () => Promise<unknown>) => Promise<boolean>;
};

/**
 * Track the submission of answers: one at a time, with the message of a rejected submission.
 *
 * The message is removed once the submission state of the page changes, e.g. when the moderator opens the submission
 * again, so it does not claim a state that is outdated.
 *
 * @param submissionOpen whether the page accepts answers
 * @param closesAt end of the countdown
 * @returns The submission state.
 */
export function useSubmission(submissionOpen: boolean, closesAt: string | null): Submission {
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');
    const sending = useRef(false);
    // The view may be left while a submission is still sent, its outcome then belongs to nobody.
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    useEffect(() => setProblem(''), [submissionOpen, closesAt]);

    const run = async(send: () => Promise<unknown>): Promise<boolean> => {
        if (sending.current) {
            return false;
        }
        sending.current = true;
        setBusy(true);
        setProblem('');
        try {
            await send();
            return true;
        } catch (error) {
            if (!mounted.current) {
                return false;
            }
            if (error instanceof ApiError && [STATUS_NO_RESPONSE, 409, 412, 422].includes(error.status)) {
                // Shown next to the submit button, also without network, the input is kept for another attempt.
                setProblem(errorMessage(error));
            } else {
                displayError(error);
            }
            return false;
        } finally {
            sending.current = false;
            if (mounted.current) {
                setBusy(false);
            }
        }
    };

    return {busy, problem, setProblem, run};
}
