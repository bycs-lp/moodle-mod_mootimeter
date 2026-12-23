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
 * Moodle user interface services that are not available as ESM modules yet: dialogues, toasts, filters and the edit mode.
 *
 * @module     mod_mootimeter/lib/moodle
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {ComponentType} from 'react';
import {requireAsync} from '@moodle/lms/core/amd';
import {mountReactApp} from '@moodle/lms/core/mount';
import {getString} from '@moodle/lms/core/stringUtils';
import {ApiError, STATUS_NO_RESPONSE} from './api';

type NotificationModule = {
    exception: (error: unknown) => void;
    deleteCancelPromise: (title: string, question: string, deletelabel?: string) => Promise<unknown>;
};

type ToastModule = {
    add: (message: string, options?: {type?: string}) => Promise<void>;
};

type FilterEventsModule = {
    notifyFilterContentUpdated: (nodes: HTMLElement[]) => void;
};

type ModalFormInstance = {
    events: {FORM_SUBMITTED: string};
    addEventListener: (event: string, listener: (e: CustomEvent) => void) => void;
    show: () => Promise<void>;
};

type ModalFormModule = new (config: {
    formClass: string;
    args: Record<string, unknown>;
    modalConfig: {title: string};
    saveButtonText?: string;
    returnFocus?: HTMLElement | null;
}) => ModalFormInstance;

type ModalInstance = {
    getBody: () => {get: (index: number) => HTMLElement};
    getRoot: () => {on: (event: string, listener: () => void) => void};
    hide: () => void;
};

type ModalConfig = {
    title: string;
    body: string;
    large: boolean;
    show: boolean;
    removeOnClose: boolean;
};

type ModalModule = {
    create: (config: ModalConfig) => Promise<ModalInstance>;
};

type ModalEventsModule = {
    hidden: string;
};

// Messages shown without network, loaded in advance because they can not be loaded once the network is gone.
let offlinemessages: {networkerror: string} | null = null;

/**
 * Load what error messages need in advance: without network neither the modules nor the strings can be loaded.
 */
export async function preloadErrorHandling(): Promise<void> {
    const [networkerror] = await Promise.all([
        getString('networkerror', 'mod_mootimeter'),
        requireAsync<ToastModule>('core/toast'),
        requireAsync<NotificationModule>('core/notification'),
    ]);
    offlinemessages = {networkerror};
}

/**
 * Get the message of an error to show to the user, also without network.
 *
 * @param error
 * @returns The message.
 */
export function errorMessage(error: ApiError): string {
    return error.status === STATUS_NO_RESPONSE ? offlinemessages?.networkerror ?? error.message : error.message;
}

/**
 * Escape text for HTML, core/toast renders the message as HTML.
 *
 * @param text
 * @returns The escaped text.
 */
const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Show an error. Problems reported by the API are shown as toast, unexpected errors as exception dialogue.
 *
 * @param error
 */
export async function displayError(error: unknown): Promise<void> {
    if (error instanceof ApiError) {
        try {
            await addToast(errorMessage(error), 'danger');
        } catch {
            // Without network the toast may fail to load its template, the error must not raise another one.
        }
        return;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
        // The request has been aborted on purpose, e.g. after switching the page.
        return;
    }
    const Notification = await requireAsync<NotificationModule>('core/notification');
    Notification.exception(error);
}

/**
 * Ask for the confirmation of a deletion.
 *
 * @param title
 * @param question
 * @returns Whether the user confirmed.
 */
export async function confirmDelete(title: string, question: string): Promise<boolean> {
    const Notification = await requireAsync<NotificationModule>('core/notification');
    try {
        await Notification.deleteCancelPromise(title, question, await getString('delete', 'core'));
        return true;
    } catch {
        return false;
    }
}

/**
 * Show a toast.
 *
 * @param message
 * @param type success, info, warning or danger
 */
export async function addToast(message: string, type = 'success'): Promise<void> {
    const Toast = await requireAsync<ToastModule>('core/toast');
    await Toast.add(escapeHtml(message), {type});
}

/** Event of core/edit_switch after the edit mode changed, the default action reloads the page. */
export const EDIT_MODE_SET_EVENT = 'core/edit_switch/editModeSet';

/**
 * Switch the edit mode of Moodle on, like the user does with the edit mode switch of the navigation.
 *
 * The switch of core changes the edit mode of the session and dispatches {@link EDIT_MODE_SET_EVENT}, the app
 * handles it without reloading the page. Only to be called while the app is not in the edit mode.
 */
export function enableEditMode(): void {
    const editswitch = document.querySelector<HTMLInputElement>('input[name="setmode"][data-context]');
    if (editswitch?.checked) {
        // Switched before core listened to it, so the edit mode of the session has not been changed.
        editswitch.dispatchEvent(new Event('change', {bubbles: true}));
    } else {
        editswitch?.click();
    }
}

/**
 * Tell the filters, e.g. MathJax, that content changed.
 *
 * @param node
 */
export async function notifyFilterContentUpdated(node: HTMLElement | null): Promise<void> {
    if (node) {
        const FilterEvents = await requireAsync<FilterEventsModule>('core_filters/events');
        FilterEvents.notifyFilterContentUpdated([node]);
    }
}

/**
 * Show a Moodle form (core_form\dynamic_form) in a modal, e.g. for fields that need the editor of the user.
 *
 * @param formClass PHP class of the dynamic form
 * @param args parameters of the form
 * @param title title of the modal
 * @param onSubmitted called with the result of process_dynamic_submission() after the form has been saved
 * @param returnFocus element focused after the modal is closed
 * @param saveButtonText label of the save button, the default label of core without
 */
export async function showModalForm(
    formClass: string,
    args: Record<string, unknown>,
    title: string,
    onSubmitted: (result: unknown) => void,
    returnFocus: HTMLElement | null = null,
    saveButtonText?: string,
): Promise<void> {
    const ModalForm = await requireAsync<ModalFormModule>('core_form/modalform');
    const form = new ModalForm({formClass, args, modalConfig: {title}, returnFocus, saveButtonText});
    form.addEventListener(form.events.FORM_SUBMITTED, (e) => onSubmitted(e.detail));
    await form.show();
}

/** Props every component shown with {@link showReactModal} receives in addition to its own. */
export type ModalContentProps = {
    close: () => void;
};

/**
 * Show a React component in a modal of Moodle. The component is unmounted when the modal is closed.
 *
 * @param title title of the modal
 * @param component the component to render in the body
 * @param props props of the component
 * @param large whether the modal is wide
 */
export async function showReactModal<P extends object>(
    title: string,
    component: ComponentType<P & ModalContentProps>,
    props: P,
    large = false,
): Promise<void> {
    const [Modal, ModalEvents] = await Promise.all([
        requireAsync<ModalModule>('core/modal'),
        requireAsync<ModalEventsModule>('core/modal_events'),
    ]);
    const modal = await Modal.create({title, body: '', large, show: true, removeOnClose: true});
    const container = document.createElement('div');
    container.className = 'mootimeter-modal-content';
    modal.getBody().get(0).append(container);
    const unmount = mountReactApp(container, component, {...props, close: () => modal.hide()});
    modal.getRoot().on(ModalEvents.hidden, unmount);
}

/**
 * Get the text of HTML formatted by the server, e.g. for labels.
 *
 * @param html
 * @returns The text without markup.
 */
export const plainText = (html: string): string =>
    new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
