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
 * The mootimeter application.
 *
 * @module     mod_mootimeter/app
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {getString} from '@moodle/lms/core/stringUtils';
import AddPage from './addpage';
import ContentMenu from './contentmenu';
import {ApiError, forgetPageEtag, get, getAll, PAGE_CHANGED_EVENT, patch, post, STATUS_NO_RESPONSE} from './lib/api';
import {ErrorBoundary, Loading} from './lib/components';
import {preloadStrings, useStrings} from './lib/hooks';
import {addToast, displayError, EDIT_MODE_SET_EVENT, enableEditMode, preloadErrorHandling} from './lib/moodle';
import type {AppProps, PageInfo, PageListItem, Participation, ToolInfo, ToolViewProps, Updates, View} from './lib/types';
import PageList from './pagelist';
import SettingsPanel from './settingspanel';
import StatusBar from './statusbar';
import ToolComponent from './toolcomponent';

const MIN_REFRESH_INTERVAL = 1000;

// Longest interval between two polls while the server is not reachable.
const MAX_BACKOFF_INTERVAL = 60000;

/**
 * Write the navigation state to the URL, so that a reload shows the same view.
 *
 * @param {number} pageid
 * @param {View} view
 * @param {boolean} fullscreen
 * @param {boolean} addEntry whether the back button of the browser returns to the view shown before
 */
const updateUrl = (pageid: number, view: View, fullscreen: boolean, addEntry: boolean) => {
    const url = new URL(window.location.href);
    const params: Record<string, string | null> = {
        pageid: pageid ? String(pageid) : null,
        r: view === 'results' ? '1' : null,
        o: view === 'overview' ? '1' : null,
        a: view === 'addpage' ? 'addpage' : null,
        f: fullscreen ? '1' : null,
    };
    Object.entries(params).forEach(([name, value]) => {
        if (value === null) {
            url.searchParams.delete(name);
        } else {
            url.searchParams.set(name, value);
        }
    });
    if (url.href === window.location.href) {
        return;
    }
    if (addEntry) {
        window.history.pushState(null, '', url);
    } else {
        window.history.replaceState(null, '', url);
    }
};

/**
 * Read the page and the view from the URL, the counterpart of {@link updateUrl}.
 *
 * @returns {{pageId: number, view: View}}
 */
const readUrl = (): {pageId: number; view: View} => {
    const params = new URL(window.location.href).searchParams;
    let view: View = 'question';
    if (params.get('r')) {
        view = 'results';
    } else if (params.get('o')) {
        view = 'overview';
    } else if (params.get('a')) {
        view = 'addpage';
    }
    return {pageId: Number(params.get('pageid')) || 0, view};
};

/**
 * Whether two polling results are equal, apart from the server time.
 *
 * @param {Updates} a
 * @param {Updates} b
 * @returns {boolean}
 */
const sameUpdates = (a: Updates, b: Updates): boolean =>
    a.pageList === b.pageList && a.settings === b.settings && a.answers === b.answers
    && JSON.stringify(a.participation) === JSON.stringify(b.participation);

// Differences of the clock offset below this many milliseconds are ignored, they are within the network latency.
const OFFSET_TOLERANCE = 500;

const NO_PARTICIPATION: Participation = {available: false, groupId: 0, answered: 0, active: 0, enrolled: 0};

/** The revisions of the data as polled for a page. */
type PolledUpdates = Updates & {
    // The page the revisions belong to, null until the first poll succeeded.
    pageId: number | null;
};

/**
 * Poll the revisions of the data of the activity while the browser tab is visible.
 *
 * The next poll starts once the previous one finished, a poll without response is aborted after the timeout of the
 * API client. After failures the interval doubles up to a maximum, so a server in trouble is not flooded. Switching the
 * page or the group aborts the running poll. Only the end of the session stops polling: an activity hidden for a while
 * is polled on.
 *
 * @param {number} cmId
 * @param {number} pageId the page shown
 * @param {number} groupId group of the participation
 * @param {number} refreshInterval polling interval in milliseconds
 * @returns {{updates: PolledUpdates, serverOffset: number}}
 */
function useUpdates(cmId: number, pageId: number, groupId: number, refreshInterval: number) {
    const [updates, setUpdates] = useState<PolledUpdates>(
        {pageList: 0, settings: 0, answers: 0, serverTime: '', participation: NO_PARTICIPATION, pageId: null}
    );
    // Milliseconds the clock of the server is ahead of the local clock, countdowns use the time of the server.
    const [serverOffset, setServerOffset] = useState(0);

    useEffect(() => {
        let active = true;
        let timer: number | undefined;
        let failures = 0;
        let reported = false;
        const controller = new AbortController();
        const interval = Math.max(MIN_REFRESH_INTERVAL, refreshInterval || 0);
        const poll = async() => {
            if (!document.hidden) {
                try {
                    const latest = await get<Updates>(
                        'mod_mootimeter',
                        `/instances/${cmId}/updates?pageid=${pageId}&groupid=${groupId}`,
                        {signal: controller.signal},
                    );
                    failures = 0;
                    reported = false;
                    if (active) {
                        setUpdates((old) => (old.pageId === pageId && sameUpdates(old, latest) ? old : {...latest, pageId}));
                        const offset = Date.parse(latest.serverTime) - Date.now();
                        setServerOffset((old) => (Math.abs(old - offset) < OFFSET_TOLERANCE ? old : offset));
                    }
                } catch (error) {
                    if (!active) {
                        return;
                    }
                    const status = error instanceof ApiError ? error.status : STATUS_NO_RESPONSE;
                    if ([401, 403, 404].includes(status) && !reported) {
                        reported = true;
                        displayError(error);
                    }
                    if (status === 401) {
                        active = false;
                        return;
                    }
                    // Other failures, e.g. network interruptions, are transient and retried less and less often.
                    failures++;
                }
            }
            if (active) {
                timer = window.setTimeout(poll, Math.min(MAX_BACKOFF_INTERVAL, interval * 2 ** failures));
            }
        };
        poll();
        return () => {
            active = false;
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [cmId, pageId, groupId, refreshInterval]);

    return {updates, serverOffset};
}

/**
 * The group of the participation counter, remembered per activity for the browser session.
 *
 * @param {AppProps} props
 * @returns {[number, Function]}
 */
function useGroup(props: AppProps): [number, (groupId: number) => void] {
    const key = `mod_mootimeter_group_${props.cmId}`;
    const allowed = (id: number) => (id === 0 ? props.allowAllGroups : props.groups.some((group) => group.id === id));
    const [groupId, setGroupId] = useState(() => {
        const stored = Number(window.sessionStorage.getItem(key) ?? NaN);
        return Number.isInteger(stored) && allowed(stored) ? stored : props.groupId;
    });
    const select = (id: number) => {
        window.sessionStorage.setItem(key, String(id));
        setGroupId(id);
    };
    return [groupId, select];
}

/**
 * Load a page whenever its version changes.
 *
 * @param {number} pageId the page, 0 for none
 * @param {string} version changes whenever the page has to be reloaded
 * @param {Function} onMissing called with the HTTP status if the page has been deleted (404) or hidden (403) meanwhile
 * @returns {PageInfo|null}
 */
function usePage(pageId: number, version: string, onMissing: (status: number) => void): PageInfo | null {
    const [page, setPage] = useState<PageInfo | null>(null);

    useEffect(() => {
        if (!pageId) {
            setPage(null);
            return undefined;
        }
        let active = true;
        get<PageInfo>('mod_mootimeter', `/pages/${pageId}`)
            .then((result) => active && setPage(result))
            .catch((error) => {
                // Most likely the page has been deleted or hidden, the reloaded page list selects another one.
                if (active) {
                    const status = error instanceof ApiError ? error.status : STATUS_NO_RESPONSE;
                    if (![403, 404].includes(status)) {
                        displayError(error);
                        return;
                    }
                    setPage(null);
                    onMissing(status);
                }
            });
        return () => {
            active = false;
        };
    }, [pageId, version]);

    return page?.id === pageId ? page : null;
}

/**
 * Whether the selected page has been hidden from a participant.
 *
 * @param {boolean} isModerator
 * @param {number} pageId
 * @param {PageListItem[]|null} pages the pages visible to the user
 * @returns {boolean}
 */
const isLocked = (isModerator: boolean, pageId: number, pages: PageListItem[] | null): boolean =>
    !isModerator && pageId > 0 && pages !== null && !pages.some((p) => p.id === pageId);

/**
 * Whether the settings column and the strip to unfold it are shown.
 *
 * @param {boolean} canSettings whether the current view has settings for the user
 * @param {boolean} isEditing
 * @param {boolean} settingsOpen whether the settings were unfolded outside the editing mode
 * @param {boolean} fullscreen
 * @returns {{show: boolean, toggle: boolean}}
 */
const settingsVisibility = (canSettings: boolean, isEditing: boolean, settingsOpen: boolean, fullscreen: boolean) => ({
    show: canSettings && (isEditing || settingsOpen),
    toggle: canSettings && !isEditing && !fullscreen,
});

type ContentProps = {
    pages: PageListItem[] | null;
    tools: ToolInfo[];
    pageId: number;
    view: View;
    isModerator: boolean;
    locked: boolean;
    // Whether the selected page has been deleted, not only hidden.
    deleted: boolean;
    toolprops: ToolViewProps | null;
    onAddPage: (tool: string) => void;
};

/**
 * The content column below the content menu.
 *
 * @param {ContentProps} props
 * @returns {React.JSX.Element}
 */
function Content(props: ContentProps): React.JSX.Element {
    const {pages, tools, pageId, view, isModerator, locked, deleted, toolprops, onAddPage} = props;
    const s = useStrings('mod_mootimeter', ['please_select_a_page', 'no_pages_header', 'pagelocked', 'pagedeleted']);

    if (!pages) {
        return <Loading />;
    }
    if (isModerator && (view === 'addpage' || !pageId)) {
        return <AddPage tools={tools} onAdd={onAddPage} />;
    }
    if (!pageId || locked) {
        let message = pages.length ? s.please_select_a_page : s.no_pages_header;
        if (locked) {
            message = deleted ? s.pagedeleted : s.pagelocked;
        }
        return (
            <div className="mootimeter-colcontent-preview mootimeter-width-s">
                <h4>{message}</h4>
            </div>
        );
    }
    if (!toolprops) {
        return <Loading />;
    }
    const {components} = toolprops.page;
    let specifier = components.content;
    if (view === 'results' && components.results) {
        specifier = components.results;
    } else if (view === 'overview' && isModerator && components.overview) {
        specifier = components.overview;
    }
    return (
        <ErrorBoundary resetKey={`${specifier}-${pageId}`}>
            <ToolComponent key={`${specifier}-${pageId}`} specifier={specifier} {...toolprops} />
        </ErrorBoundary>
    );
}

type SettingsToggleProps = {
    open: boolean;
    onToggle: () => void;
};

/**
 * Narrow strip that unfolds the settings column outside the editing mode.
 *
 * @param {SettingsToggleProps} props
 * @returns {React.JSX.Element}
 */
function SettingsToggle({open, onToggle}: SettingsToggleProps): React.JSX.Element {
    const s = useStrings('core', ['settings', 'showsettings', 'hidesettings']);
    const title = open ? s.hidesettings : s.showsettings;

    return (
        <button
            type="button"
            className="mootimeter-settings-toggle"
            title={title}
            aria-label={title}
            aria-expanded={open}
            aria-controls="mootimeter-col-settings"
            onClick={onToggle}
        >
            <i className="icon fa fa-gear" aria-hidden="true"></i>
            <span className="mootimeter-settings-toggle-label">{s.settings}</span>
            <i className={`icon fa ${open ? 'fa-angle-double-left' : 'fa-angle-double-right'}`} aria-hidden="true"></i>
        </button>
    );
}

/**
 * Root component, rendered by mod_mootimeter\output\app.
 *
 * @param {AppProps} props
 * @returns {React.JSX.Element}
 */
export default function App(props: AppProps): React.JSX.Element {
    const {cmId, isModerator} = props;

    const [pages, setPages] = useState<PageListItem[] | null>(null);
    const [tools, setTools] = useState<ToolInfo[]>([]);
    const [isEditing, setIsEditing] = useState(props.isEditing);
    const [pageId, setPageId] = useState(props.pageId);
    const [view, setView] = useState<View>(props.view);
    const [fullscreen, setFullscreen] = useState(props.fullscreen);
    // Outside the editing mode moderators can unfold the settings without switching the mode.
    const [settingsOpen, setSettingsOpen] = useState(false);
    // Incremented by own actions so that the data of the page is reloaded immediately.
    const [localVersion, setLocalVersion] = useState(0);
    const [pagesReload, setPagesReload] = useState(0);
    // The page that has been deleted while it was shown.
    const [deletedPageId, setDeletedPageId] = useState(0);
    const [announcement, setAnnouncement] = useState('');
    // Whether the heading of the next page shown gets the focus, after the user selected the page.
    const focusHeading = useRef(false);
    const a = useStrings('mod_mootimeter', [
        'announce_pagesadded', 'announce_resultspublished', 'announce_submissionclosed', 'announce_submissionopened',
    ]);

    // Whether the next change of the view was made by the user, others do not get an entry in the browser history.
    const navigated = useRef(false);

    const refresh = useCallback(() => setLocalVersion((version) => version + 1), []);
    const reloadPages = useCallback(() => setPagesReload((count) => count + 1), []);

    useEffect(() => {
        preloadErrorHandling().catch(displayError);
        preloadStrings('mod_mootimeter', ['loading', 'pagelocked', 'pagedeleted', 'please_select_a_page']).catch(displayError);
    }, []);

    useEffect(() => {
        updateUrl(pageId, view, fullscreen, navigated.current);
        navigated.current = false;
    }, [pageId, view, fullscreen]);

    // The back and forward buttons of the browser.
    useEffect(() => {
        const listener = () => {
            const target = readUrl();
            setPageId(target.pageId);
            setView(target.view);
        };
        window.addEventListener('popstate', listener);
        return () => window.removeEventListener('popstate', listener);
    }, []);

    // The edit mode switch of core changes the edit mode of the session, the app follows without reloading the page.
    useEffect(() => {
        const listener = (e: Event) => {
            e.preventDefault();
            setIsEditing(Boolean((e as CustomEvent<{editMode: boolean}>).detail?.editMode));
        };
        document.addEventListener(EDIT_MODE_SET_EVENT, listener);
        return () => document.removeEventListener(EDIT_MODE_SET_EVENT, listener);
    }, []);

    // A change has been rejected because somebody else changed the page: reload it, so the next save is based on it.
    useEffect(() => {
        document.addEventListener(PAGE_CHANGED_EVENT, refresh);
        return () => document.removeEventListener(PAGE_CHANGED_EVENT, refresh);
    }, [refresh]);

    const [groupId, setGroupId] = useGroup(props);
    const {updates, serverOffset} = useUpdates(cmId, pageId, groupId, props.refreshInterval);
    // The data is loaded once the revisions of the page are known, otherwise the first poll would load it again.
    const polled = updates.pageId !== null;
    const ready = updates.pageId === pageId;

    useEffect(() => {
        if (!polled) {
            return undefined;
        }
        let active = true;
        getAll<PageListItem>('mod_mootimeter', `/instances/${cmId}/pages?sort=number`)
            .then((list) => active && setPages((old) => {
                if (!isModerator && old && list.length > old.length) {
                    setAnnouncement(a.announce_pagesadded);
                }
                return list;
            }))
            .catch(displayError);
        return () => {
            active = false;
        };
    }, [cmId, polled, updates.pageList, pagesReload]);

    useEffect(() => {
        if (isModerator) {
            getAll<ToolInfo>('mod_mootimeter', '/tools?sort=name').then(setTools).catch(displayError);
        }
    }, [isModerator]);

    // Select another page if the selected one disappeared, or the only one if nothing is selected.
    // Participants keep a page the teacher has hidden and see a notice until it is shown again.
    useEffect(() => {
        if (!pages) {
            return;
        }
        if (isModerator && pageId && !pages.some((p) => p.id === pageId)) {
            setPageId(pages.length ? pages[0].id : 0);
            setView('question');
        } else if (!pageId && pages.length === 1 && view !== 'addpage') {
            setPageId(pages[0].id);
        }
    }, [pages, pageId, view, isModerator]);

    const locked = isLocked(isModerator, pageId, pages);

    const pageVersion = `${updates.settings}:${isModerator ? updates.answers : 0}:${localVersion}`;
    const page = usePage(ready ? pageId : 0, pageVersion, (status) => {
        if (status === 404) {
            setDeletedPageId(pageId);
        }
        forgetPageEtag(pageId);
        reloadPages();
    });

    // The first participant showing the page starts its default countdown.
    useEffect(() => {
        if (!page || isModerator || !page.countdownArmed) {
            return undefined;
        }
        let active = true;
        let timer: number | undefined;
        // Transient failures are retried less and less often until the page changes.
        const register = (attempt: number) => {
            post<PageInfo>('mod_mootimeter', `/pages/${page.id}/views`)
                .then(() => active && refresh())
                .catch((error) => {
                    if (!active) {
                        return;
                    }
                    const transient = !(error instanceof ApiError) || [STATUS_NO_RESPONSE, 409].includes(error.status);
                    if (transient) {
                        const delay = Math.min(MAX_BACKOFF_INTERVAL, 1000 * 2 ** attempt);
                        timer = window.setTimeout(() => register(attempt + 1), delay);
                    } else {
                        displayError(error);
                    }
                });
        };
        register(0);
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [page?.id, page?.countdownArmed]);

    // Announce changes of the teacher that matter to participants, background updates do not move the focus.
    const previous = useRef<PageInfo | null>(null);
    useEffect(() => {
        const before = previous.current;
        previous.current = page;
        if (!page || !before || before.id !== page.id || isModerator) {
            return;
        }
        if (!before.canViewResults && page.canViewResults) {
            setAnnouncement(a.announce_resultspublished);
        } else if (before.submissionOpen !== page.submissionOpen) {
            setAnnouncement(page.submissionOpen ? a.announce_submissionopened : a.announce_submissionclosed);
        }
    }, [page]);

    // After the user selected a page, its heading gets the focus.
    useEffect(() => {
        if (!page || !focusHeading.current) {
            return undefined;
        }
        focusHeading.current = false;
        // The tool renders the heading once its module and data are loaded.
        let attempts = 0;
        const timer = window.setInterval(() => {
            const heading = document.querySelector<HTMLElement>('#mootimeter-pagecontent h4');
            if (heading || ++attempts > 30) {
                window.clearInterval(timer);
                if (heading) {
                    heading.tabIndex = -1;
                    heading.focus();
                }
            }
        }, 100);
        return () => window.clearInterval(timer);
    }, [page?.id]);

    const selectPage = (id: number) => {
        focusHeading.current = id !== pageId;
        navigated.current = id !== pageId || view !== 'question';
        setPageId(id);
        setView('question');
    };

    const selectView = (selected: View) => {
        navigated.current = selected !== view;
        setView(selected);
    };

    // A double click must not add two pages.
    const adding = useRef(false);
    const addPage = async(tool: string) => {
        if (adding.current) {
            return;
        }
        adding.current = true;
        try {
            const created = await post<PageInfo>('mod_mootimeter', `/instances/${cmId}/pages`, {tool});
            setPages(await getAll<PageListItem>('mod_mootimeter', `/instances/${cmId}/pages?sort=number`));
            // A new page has to be configured.
            if (!isEditing) {
                enableEditMode();
                setIsEditing(true);
            }
            setPageId(created.id);
            setView('question');
        } catch (error) {
            displayError(error);
        } finally {
            adding.current = false;
        }
    };

    const movePage = (id: number, position: number) => {
        if (pages) {
            const reordered = pages.filter((p) => p.id !== id);
            reordered.splice(position, 0, pages.find((p) => p.id === id) as PageListItem);
            setPages(reordered.map((p, index) => ({...p, number: index + 1})));
        }
        patch('mod_mootimeter', `/pages/${id}`, {position})
            .catch(displayError)
            // Reload in any case, after a failure this restores the order of the server.
            .finally(reloadPages);
    };

    const toggleVisibility = async(item: PageListItem) => {
        try {
            const changed = await patch<PageInfo>('mod_mootimeter', `/pages/${item.id}`, {visible: !item.visible});
            // The response is the changed page, only the page list needs to be reloaded.
            setPages((old) => old && old.map((p) => (p.id === item.id ? {...p, visible: changed.visible} : p)));
            addToast(await getString(changed.visible ? 'page_shown' : 'page_hidden', 'mod_mootimeter', item.number));
            if (item.id === pageId) {
                refresh();
            }
        } catch (error) {
            displayError(error);
        }
    };

    const currentPage = locked ? null : page;
    const toolprops: ToolViewProps | null = currentPage ? {
        page: currentPage,
        isModerator,
        isEditing,
        settingsVersion: `${updates.settings}:${localVersion}`,
        answersVersion: `${updates.answers}:${localVersion}`,
        refresh,
    } : null;

    const canSettings = isModerator && toolprops !== null && view !== 'addpage';
    const settings = settingsVisibility(canSettings, isEditing, settingsOpen, fullscreen);
    const showContentMenu = toolprops && !(isModerator && view === 'addpage');

    return (
        <div
            className={`container-fluid px-0 mootimetercontainer isNotNewPage${fullscreen ? ' fullscreen' : ''}`}
            id="mootimeter-main-container"
        >
            <div className="row g-0">
                <div id="mootimeter-col-left" className={settings.show ? '' : 'mootimeter-pagesonly'}>
                    <div className="mootimetercol mootimetercolpages" id="mootimeter-pages-col">
                        {pages ? (
                            <PageList
                                pages={pages}
                                selected={pageId}
                                isEditing={isModerator && isEditing}
                                onSelect={selectPage}
                                onAddPage={() => selectView('addpage')}
                                onMove={movePage}
                                onToggleVisibility={isModerator ? toggleVisibility : undefined}
                            />
                        ) : <Loading />}
                    </div>
                    {settings.show && toolprops && (
                        <div className="mootimetercol mootimetercoledit" id="mootimeter-col-settings" data-mootimeter-editing>
                            <ErrorBoundary resetKey={`settings-${pageId}`}>
                                <SettingsPanel
                                    key={`settings-${pageId}`}
                                    {...toolprops}
                                    onDeleted={() => {
                                        const remaining = (pages ?? []).filter((p) => p.id !== pageId);
                                        setPages(remaining);
                                        setPageId(remaining.length ? remaining[0].id : 0);
                                        setView('question');
                                        reloadPages();
                                    }}
                                />
                            </ErrorBoundary>
                        </div>
                    )}
                    {settings.toggle && (
                        <SettingsToggle open={settingsOpen} onToggle={() => setSettingsOpen(!settingsOpen)} />
                    )}
                </div>
                <div className="mootimetercol mootimetercolcontent">
                    {showContentMenu && toolprops && (<>
                        <ContentMenu
                            {...toolprops}
                            view={view}
                            fullscreen={fullscreen}
                            onView={selectView}
                            onFullscreen={setFullscreen}
                        />
                        {toolprops.page.supportsAnswers && <StatusBar
                            page={toolprops.page}
                            isModerator={isModerator}
                            serverOffset={serverOffset}
                            participation={updates.participation}
                            groupMode={props.groupMode}
                            groups={props.groups}
                            allowAllGroups={props.allowAllGroups}
                            onGroup={setGroupId}
                            onExpired={refresh}
                        />}
                    </>)}
                    <div className="visually-hidden" aria-live="polite">{announcement}</div>
                    <div className="mootimeter-content-wrapper" id="mootimeter-pagecontent">
                        <Content
                            pages={pages}
                            tools={tools}
                            pageId={pageId}
                            view={view}
                            isModerator={isModerator}
                            locked={locked}
                            deleted={deletedPageId === pageId}
                            toolprops={toolprops}
                            onAddPage={addPage}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
