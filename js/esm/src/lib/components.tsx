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
 * UI components shared between mod_mootimeter and the mootimetertool subplugins.
 *
 * The markup reuses the CSS classes of styles.scss.
 *
 * @module     mod_mootimeter/lib/components
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {Component, useEffect, useRef, useState, type ErrorInfo, type ReactNode} from 'react';
import {Pagination} from '@moodlehq/design-system';
import {patch} from './api';
import {useStrings} from './hooks';
import {confirmDelete, displayError, notifyFilterContentUpdated} from './moodle';
import type {PageInfo} from './types';

type IconButtonProps = {
    icon: string;
    title: string;
    onClick: () => void;
    active?: boolean;
    disabled?: boolean;
};

/**
 * Round button with an icon only, used in the content menu.
 *
 * @param {IconButtonProps} props
 * @returns {React.JSX.Element}
 */
export function IconButton({icon, title, onClick, active = false, disabled = false}: IconButtonProps): React.JSX.Element {
    return (
        <button
            type="button"
            className={`mootimeter-btn-icon-only-rounded${active ? ' active' : ''}`}
            title={title}
            aria-label={title}
            aria-pressed={active}
            disabled={disabled}
            onClick={onClick}
        >
            <i className={`icon fa ${icon}`} aria-hidden="true"></i>
        </button>
    );
}

type TransparentButtonProps = {
    icon: string;
    title: string;
    // Omitted when a surrounding element handles the click.
    onClick?: () => void;
    className?: string;
};

/**
 * Transparent button with an icon only.
 *
 * @param {TransparentButtonProps} props
 * @returns {React.JSX.Element}
 */
export function TransparentButton({icon, title, onClick, className = ''}: TransparentButtonProps): React.JSX.Element {
    return (
        <button
            type="button"
            className={`mootimeter-btn-icon-only-transparent ${className}`}
            title={title}
            aria-label={title}
            onClick={onClick}
        >
            <i className={`icon fa ${icon}`} aria-hidden="true"></i>
        </button>
    );
}

type IconTextButtonProps = {
    icon: string;
    text: string;
    onClick: () => void;
    className?: string;
};

/**
 * Button with an icon and a text, e.g. to add an entry to a list.
 *
 * @param {IconTextButtonProps} props
 * @returns {React.JSX.Element}
 */
export function IconTextButton({icon, text, onClick, className = ''}: IconTextButtonProps): React.JSX.Element {
    return (
        <button type="button" className={`button-icon-with-text mootimeter-btn-reset ${className}`} onClick={onClick}>
            <span className="mootimeter-btn-icon-only-transparent" aria-hidden="true">
                <i className={`icon fa ${icon}`}></i>
            </span>
            <span>{text}</span>
        </button>
    );
}

type SubmitButtonProps = {
    label: string;
    busy: boolean;
    disabled?: boolean;
    className?: string;
    onClick?: () => void;
};

/**
 * Submit button that does nothing but showing a spinner while the submission is sent, so slow networks do not lead to
 * repeated submissions. It stays focusable, a disabled button would lose the focus of the keyboard.
 *
 * @param {SubmitButtonProps} props
 * @returns {React.JSX.Element}
 */
export function SubmitButton(
    {label, busy, disabled = false, className = 'mootimeter-btn mootimeter-btn-full', onClick}: SubmitButtonProps
): React.JSX.Element {
    const blocked = busy || disabled;
    return (
        <button
            type={onClick ? 'button' : 'submit'}
            className={className}
            aria-disabled={blocked}
            aria-busy={busy}
            onClick={(e) => {
                if (blocked) {
                    e.preventDefault();
                } else {
                    onClick?.();
                }
            }}
        >
            {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>}
            {label}
        </button>
    );
}

type AnonymityHintProps = {
    page: PageInfo;
    isModerator: boolean;
    // Shown unless the page is anonymous.
    named?: string;
};

/**
 * Tells participants next to the submission who will know that the answer is theirs.
 *
 * @param {AnonymityHintProps} props
 * @returns {React.JSX.Element|null}
 */
export function AnonymityHint({page, isModerator, named}: AnonymityHintProps): React.JSX.Element | null {
    const s = useStrings('mod_mootimeter', ['anonymityhint_anonymous', 'anonymityhint_named']);
    if (isModerator || !page.submissionOpen) {
        return null;
    }
    return (
        <small className="d-block" data-region="anonymityhint">
            {page.anonymousMode ? s.anonymityhint_anonymous : named ?? s.anonymityhint_named}
        </small>
    );
}

type ErrorBoundaryProps = {
    children: ReactNode;
    // Changes reset the boundary, e.g. the page shown.
    resetKey: string;
};

type ErrorBoundaryState = {
    error: Error | null;
    resetKey: string;
};

/**
 * Catches errors of a view, so a failing tool does not empty the whole activity.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = {error: null, resetKey: this.props.resetKey};

    /**
     * Remember the error to show the fallback.
     *
     * @param {Error} error
     * @returns {Partial<ErrorBoundaryState>}
     */
    static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
        return {error};
    }

    /**
     * Show the view again once the user switched to another page or view.
     *
     * @param {ErrorBoundaryProps} props
     * @param {ErrorBoundaryState} state
     * @returns {Partial<ErrorBoundaryState>|null}
     */
    static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
        return props.resetKey === state.resetKey ? null : {error: null, resetKey: props.resetKey};
    }

    /**
     * Report the error.
     *
     * @param {Error} error
     * @param {ErrorInfo} info
     */
    componentDidCatch(error: Error, info: ErrorInfo): void {
        displayError(Object.assign(error, {backtrace: info.componentStack}));
    }

    /**
     * Render the view or, after an error, a notice.
     *
     * @returns {ReactNode}
     */
    render(): ReactNode {
        return this.state.error ? <ViewFailed /> : this.props.children;
    }
}

/**
 * Notice shown instead of a view that failed.
 *
 * @returns {React.JSX.Element}
 */
function ViewFailed(): React.JSX.Element {
    const s = useStrings('mod_mootimeter', ['viewfailed']);
    return (
        <div className="mootimeter-colcontent-preview mootimeter-width-s" role="alert">
            <p>{s.viewfailed}</p>
        </div>
    );
}

type NotificationProps = {
    type: 'success' | 'info' | 'warning' | 'danger';
    text: string;
    icon?: string;
    iconclass?: string;
};

/**
 * Inline notification.
 *
 * @param {NotificationProps} props
 * @returns {React.JSX.Element}
 */
export function Notification({type, text, icon = '', iconclass = ''}: NotificationProps): React.JSX.Element {
    return (
        <div className={`mootimeter-colcontent-preview-notification notification-${type}`} role="status">
            <span className={iconclass}><i className={`icon fa ${icon}`} aria-hidden="true"></i></span>
            <p>{text}</p>
        </div>
    );
}

type FormattedHtmlProps = {
    html: string;
    tag?: 'span' | 'div' | 'h4';
    className?: string;
};

/**
 * Render HTML that was formatted by format_string() on the server and notify the filters (e.g. MathJax).
 *
 * @param {FormattedHtmlProps} props
 * @returns {React.JSX.Element}
 */
export function FormattedHtml({html, tag = 'span', className = ''}: FormattedHtmlProps): React.JSX.Element {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        notifyFilterContentUpdated(ref.current);
    }, [html]);
    return React.createElement(tag, {ref, className, dangerouslySetInnerHTML: {__html: html}});
}

type QuestionHeaderProps = {
    page: PageInfo;
    children?: ReactNode;
    // Small buttons of moderators next to the tool name.
    actions?: ReactNode;
};

/**
 * Header of a question view with the tool name and the question.
 *
 * @param {QuestionHeaderProps} props
 * @returns {React.JSX.Element}
 */
export function QuestionHeader({page, children, actions}: QuestionHeaderProps): React.JSX.Element {
    const s = useStrings('mod_mootimeter', ['submissionclosed']);
    const pill = <div className="mootimeter-pill"><span>{page.toolName}</span></div>;
    return (
        <div className="mootimeter-colcontent-preview-header filter_mathjaxloader_equation">
            {actions ? <div className="mootimeter-header-actions">{pill}{actions}</div> : pill}
            <FormattedHtml tag="h4" html={page.questionHtml} />
            {!page.submissionOpen && <Notification type="info" icon="fa-lock" text={s.submissionclosed} />}
            {children}
        </div>
    );
}

type ChoiceProps = {
    type: 'checkbox' | 'radio';
    checked: boolean;
    label: ReactNode;
    onChange: (checked: boolean) => void;
    name?: string;
    disabled?: boolean;
    wrapperclass?: string;
};

/**
 * Checkbox or radio button with label.
 *
 * @param {ChoiceProps} props
 * @returns {React.JSX.Element}
 */
export function Choice(
    {type, checked, label, onChange, name, disabled = false, wrapperclass = ''}: ChoiceProps
): React.JSX.Element {
    const prefix = type === 'checkbox' ? 'mootimeter-checkbox' : 'mootimeter-radio-btn';
    const iconprefix = type === 'checkbox' ? 'checkbox' : 'radio-btn';
    return (
        <div className={`${prefix} ${wrapperclass}`}>
            <label>
                <input
                    type={type}
                    className={type === 'checkbox' ? 'mootimeter-checkbox-switch' : 'mootimeter-radio-btn'}
                    name={name}
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) => onChange(e.target.checked)}
                />
                <span className={`${iconprefix}-icon-wrapper`}>
                    <i className={`icon fa fa-check ${iconprefix}-icon`} aria-hidden="true"></i>
                </span>
                <span>{label}</span>
            </label>
        </div>
    );
}

type SettingProps<T> = {
    onSave: (value: T) => Promise<unknown>;
};

type TextSettingProps = {
    value: string;
    placeholder?: string;
    label: string;
    maxLength?: number;
    // Entity tag of the data the value belongs to, passed to onSave as it was when the editing started.
    etag?: string;
    onSave: (value: string, etag?: string) => Promise<unknown>;
};

/**
 * Text input that saves a setting when it loses the focus.
 *
 * While the field has the focus it is an active draft: reloads keep the typed text and do not replace the entity tag the
 * draft is based on (data-mootimeter-editing, see lib/api), so saving it is rejected if somebody else changed the page.
 *
 * @param {TextSettingProps} props
 * @returns {React.JSX.Element}
 */
export function TextSetting({value, placeholder, label, maxLength, etag, onSave}: TextSettingProps): React.JSX.Element {
    const [current, setCurrent] = useState(value);
    const focused = useRef(false);
    const draftEtag = useRef(etag);

    useEffect(() => {
        if (!focused.current) {
            setCurrent(value);
        }
    }, [value]);

    const store = () => {
        focused.current = false;
        if (current === value) {
            return;
        }
        onSave(current, draftEtag.current).catch(displayError);
    };

    return (
        <input
            type="text"
            className="mootimeter-input mootimeterfullwidth mootimeter_settings_selector"
            aria-label={label}
            placeholder={placeholder}
            maxLength={maxLength}
            value={current}
            data-mootimeter-editing
            onFocus={() => {
                focused.current = true;
                draftEtag.current = etag;
            }}
            onChange={(e) => setCurrent(e.target.value)}
            onBlur={store}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
    );
}

type NumberSettingProps = SettingProps<number> & {
    value: number;
    label: string;
    min?: number;
    max?: number;
    step?: number;
};

// The buttons of a number input save once the user stopped clicking.
const NUMBER_SAVE_DELAY = 800;

/**
 * Number input with up and down buttons that saves a setting. A rejected value is replaced by the stored one.
 *
 * @param {NumberSettingProps} props
 * @returns {React.JSX.Element}
 */
export function NumberSetting(
    {value, label, min = 0, max = Number.MAX_SAFE_INTEGER, step = 1, onSave}: NumberSettingProps
): React.JSX.Element {
    const [current, setCurrent] = useState(String(value));
    const timer = useRef<number | undefined>(undefined);
    // The value set with the buttons that is not saved yet.
    const pending = useRef<number | null>(null);
    // The value sent last, the stored value follows once the page has been reloaded.
    const sent = useRef(value);

    useEffect(() => {
        sent.current = value;
        if (pending.current === null) {
            setCurrent(String(value));
        }
    }, [value]);

    const limit = (newvalue: number) => Math.min(max, Math.max(min, Number.isFinite(newvalue) ? Math.trunc(newvalue) : min));

    const forgetPending = () => {
        window.clearTimeout(timer.current);
        pending.current = null;
    };

    const store = (newvalue: number) => {
        forgetPending();
        const cleaned = limit(newvalue);
        setCurrent(String(cleaned));
        if (cleaned === sent.current) {
            return;
        }
        sent.current = cleaned;
        onSave(cleaned).catch((error) => {
            sent.current = value;
            setCurrent(String(value));
            displayError(error);
        });
    };
    const latestStore = useRef(store);
    latestStore.current = store;

    const change = (difference: number) => {
        const changed = limit(Number(current) + difference);
        setCurrent(String(changed));
        pending.current = changed;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => latestStore.current(changed), NUMBER_SAVE_DELAY);
    };

    useEffect(() => () => {
        if (pending.current !== null) {
            latestStore.current(pending.current);
        }
    }, []);

    return (
        <div className="mootimeter-number-input">
            <label>
                <span className="mootimeter-number-input-wrapper">
                    <input
                        type="number"
                        className="mootimeter_settings_selector"
                        min={min}
                        max={max === Number.MAX_SAFE_INTEGER ? undefined : max}
                        step={step}
                        value={current}
                        onChange={(e) => {
                            // Typing replaces the value set with the buttons.
                            forgetPending();
                            setCurrent(e.target.value);
                        }}
                        onBlur={() => store(Number(current))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                    />
                    <button
                        type="button"
                        className="mootimeter-btn-icon-only-transparent mootimeter-number-input-btn-up"
                        aria-hidden="true"
                        tabIndex={-1}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => change(step)}
                    >
                        <i className="icon fa fa-sort-up" aria-hidden="true"></i>
                    </button>
                    <button
                        type="button"
                        className="mootimeter-btn-icon-only-transparent mootimeter-number-input-btn-down"
                        aria-hidden="true"
                        tabIndex={-1}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => change(-step)}
                    >
                        <i className="icon fa fa-sort-down" aria-hidden="true"></i>
                    </button>
                </span>
                {label}
            </label>
        </div>
    );
}

type CheckboxSettingProps = SettingProps<boolean> & {
    value: boolean;
    label: string;
    disabled?: boolean;
};

/**
 * Checkbox that saves a setting.
 *
 * @param {CheckboxSettingProps} props
 * @returns {React.JSX.Element}
 */
export function CheckboxSetting({value, label, disabled = false, onSave}: CheckboxSettingProps): React.JSX.Element {
    const [current, setCurrent] = useState(value);

    useEffect(() => setCurrent(value), [value]);

    const change = (checked: boolean) => {
        setCurrent(checked);
        onSave(checked).catch((error) => {
            setCurrent(value);
            displayError(error);
        });
    };

    return <Choice type="checkbox" checked={current} label={label} disabled={disabled} onChange={change} />;
}

type AnonymousModeSettingProps = {
    page: PageInfo;
    onStored?: () => void;
};

/**
 * The anonymous mode setting, it can not be changed once answers exist.
 *
 * @param {AnonymousModeSettingProps} props
 * @returns {React.JSX.Element}
 */
export function AnonymousModeSetting({page, onStored}: AnonymousModeSettingProps): React.JSX.Element {
    const s = useStrings('mod_mootimeter', ['anonymousmode', 'anonymousmode_desc']);
    return (
        <CheckboxSetting
            value={page.anonymousMode}
            label={`${s.anonymousmode} ${s.anonymousmode_desc}`}
            disabled={page.hasAnswers}
            onSave={(anonymousMode) => patch('mod_mootimeter', `/pages/${page.id}`, {anonymousMode}).then(() => onStored?.())}
        />
    );
}

/**
 * Horizontal divider of the settings column.
 *
 * @returns {React.JSX.Element}
 */
export function Divider(): React.JSX.Element {
    return <hr className="divider" />;
}

/**
 * Loading indicator.
 *
 * @returns {React.JSX.Element}
 */
export function Loading(): React.JSX.Element {
    const s = useStrings('mod_mootimeter', ['loading']);
    return (
        <div className="mootimeter-render-loading" role="status">
            <span className="spinner-border spinner-border-sm" aria-hidden="true"></span> {s.loading}
        </div>
    );
}

export type OverviewRow = {
    id: number;
    fullName: string;
    // Formatted for the user by the server, null in the anonymous mode.
    createdAtText: string | null;
};

type OverviewTableProps<T extends OverviewRow> = {
    rows: T[];
    // Number of the first row, the rows of later pages continue the numbering.
    offset: number;
    totalPages: number;
    currentPage: number;
    onPageChange: (page: number) => void;
    renderAnswer: (row: T) => ReactNode;
    onDelete: (row: T) => Promise<unknown>;
    deleteTitle: string;
    deleteQuestion: string;
    className?: string;
};

/**
 * Table of the answer overview.
 *
 * @param {OverviewTableProps} props
 * @returns {React.JSX.Element}
 */
export function OverviewTable<T extends OverviewRow>(props: OverviewTableProps<T>): React.JSX.Element {
    const {rows, offset, totalPages, currentPage, onPageChange, renderAnswer, onDelete, deleteTitle, deleteQuestion} = props;
    const s = useStrings('core', ['name', 'answer', 'date', 'time', 'options', 'delete', 'nothingtodisplay', 'previous', 'next']);
    const m = useStrings('mod_mootimeter', ['show_answer_overview']);

    const remove = async(row: T) => {
        if (await confirmDelete(deleteTitle, deleteQuestion)) {
            onDelete(row).catch(displayError);
        }
    };

    return (
        <div className={`mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto ${props.className ?? ''}`}>
            <table className="table">
                <caption className="sr-only">{m.show_answer_overview}</caption>
                <thead>
                    <tr>
                        <th scope="col">#</th>
                        <th scope="col">{s.name}</th>
                        <th scope="col">{s.answer}</th>
                        <th scope="col">{s.date} / {s.time}</th>
                        <th scope="col">{s.options}</th>
                    </tr>
                </thead>
                <tbody>
                    {!rows.length && (
                        <tr>
                            <td colSpan={5}>{s.nothingtodisplay}</td>
                        </tr>
                    )}
                    {rows.map((row, index) => (
                        <tr key={row.id}>
                            <td>{offset + index + 1}</td>
                            <td>{row.fullName}</td>
                            <td>{renderAnswer(row)}</td>
                            <td>{row.createdAtText ?? ''}</td>
                            <td>
                                <IconButton icon="fa-trash" title={s.delete} onClick={() => remove(row)} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {totalPages > 1 && (
                <Pagination
                    totalPages={totalPages}
                    currentPage={currentPage}
                    onPageChange={onPageChange}
                    ariaLabel={m.show_answer_overview}
                    previousPageLabel={s.previous}
                    nextPageLabel={s.next}
                />
            )}
        </div>
    );
}
