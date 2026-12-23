var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * The mootimeter application.
 *
 * @module     mod_mootimeter/app
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { getString } from "@moodle/lms/core/stringUtils";
import AddPage from "./addpage";
import ContentMenu from "./contentmenu";
import { ApiError, forgetPageEtag, get, getAll, PAGE_CHANGED_EVENT, patch, post, STATUS_NO_RESPONSE } from "./lib/api";
import { ErrorBoundary, Loading } from "./lib/components";
import { preloadStrings, useStrings } from "./lib/hooks";
import { addToast, displayError, EDIT_MODE_SET_EVENT, enableEditMode, preloadErrorHandling } from "./lib/moodle";
import PageList from "./pagelist";
import SettingsPanel from "./settingspanel";
import StatusBar from "./statusbar";
import ToolComponent from "./toolcomponent";
const MIN_REFRESH_INTERVAL = 1e3;
const MAX_BACKOFF_INTERVAL = 6e4;
const updateUrl = /* @__PURE__ */ __name((pageid, view, fullscreen, addEntry) => {
  const url = new URL(window.location.href);
  const params = {
    pageid: pageid ? String(pageid) : null,
    r: view === "results" ? "1" : null,
    o: view === "overview" ? "1" : null,
    a: view === "addpage" ? "addpage" : null,
    f: fullscreen ? "1" : null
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
    window.history.pushState(null, "", url);
  } else {
    window.history.replaceState(null, "", url);
  }
}, "updateUrl");
const readUrl = /* @__PURE__ */ __name(() => {
  const params = new URL(window.location.href).searchParams;
  let view = "question";
  if (params.get("r")) {
    view = "results";
  } else if (params.get("o")) {
    view = "overview";
  } else if (params.get("a")) {
    view = "addpage";
  }
  return { pageId: Number(params.get("pageid")) || 0, view };
}, "readUrl");
const sameUpdates = /* @__PURE__ */ __name((a, b) => a.pageList === b.pageList && a.settings === b.settings && a.answers === b.answers && JSON.stringify(a.participation) === JSON.stringify(b.participation), "sameUpdates");
const OFFSET_TOLERANCE = 500;
const NO_PARTICIPATION = { available: false, groupId: 0, answered: 0, active: 0, enrolled: 0 };
function useUpdates(cmId, pageId, groupId, refreshInterval) {
  const [updates, setUpdates] = useState(
    { pageList: 0, settings: 0, answers: 0, serverTime: "", participation: NO_PARTICIPATION, pageId: null }
  );
  const [serverOffset, setServerOffset] = useState(0);
  useEffect(() => {
    let active = true;
    let timer;
    let failures = 0;
    let reported = false;
    const controller = new AbortController();
    const interval = Math.max(MIN_REFRESH_INTERVAL, refreshInterval || 0);
    const poll = /* @__PURE__ */ __name(async () => {
      if (!document.hidden) {
        try {
          const latest = await get(
            "mod_mootimeter",
            `/instances/${cmId}/updates?pageid=${pageId}&groupid=${groupId}`,
            { signal: controller.signal }
          );
          failures = 0;
          reported = false;
          if (active) {
            setUpdates((old) => old.pageId === pageId && sameUpdates(old, latest) ? old : { ...latest, pageId });
            const offset = Date.parse(latest.serverTime) - Date.now();
            setServerOffset((old) => Math.abs(old - offset) < OFFSET_TOLERANCE ? old : offset);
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
          failures++;
        }
      }
      if (active) {
        timer = window.setTimeout(poll, Math.min(MAX_BACKOFF_INTERVAL, interval * 2 ** failures));
      }
    }, "poll");
    poll();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [cmId, pageId, groupId, refreshInterval]);
  return { updates, serverOffset };
}
__name(useUpdates, "useUpdates");
function useGroup(props) {
  const key = `mod_mootimeter_group_${props.cmId}`;
  const allowed = /* @__PURE__ */ __name((id) => id === 0 ? props.allowAllGroups : props.groups.some((group) => group.id === id), "allowed");
  const [groupId, setGroupId] = useState(() => {
    const stored = Number(window.sessionStorage.getItem(key) ?? NaN);
    return Number.isInteger(stored) && allowed(stored) ? stored : props.groupId;
  });
  const select = /* @__PURE__ */ __name((id) => {
    window.sessionStorage.setItem(key, String(id));
    setGroupId(id);
  }, "select");
  return [groupId, select];
}
__name(useGroup, "useGroup");
function usePage(pageId, version, onMissing) {
  const [page, setPage] = useState(null);
  useEffect(() => {
    if (!pageId) {
      setPage(null);
      return void 0;
    }
    let active = true;
    get("mod_mootimeter", `/pages/${pageId}`).then((result) => active && setPage(result)).catch((error) => {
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
__name(usePage, "usePage");
const isLocked = /* @__PURE__ */ __name((isModerator, pageId, pages) => !isModerator && pageId > 0 && pages !== null && !pages.some((p) => p.id === pageId), "isLocked");
const settingsVisibility = /* @__PURE__ */ __name((canSettings, isEditing, settingsOpen, fullscreen) => ({
  show: canSettings && (isEditing || settingsOpen),
  toggle: canSettings && !isEditing && !fullscreen
}), "settingsVisibility");
function Content(props) {
  const { pages, tools, pageId, view, isModerator, locked, deleted, toolprops, onAddPage } = props;
  const s = useStrings("mod_mootimeter", ["please_select_a_page", "no_pages_header", "pagelocked", "pagedeleted"]);
  if (!pages) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 301,
      columnNumber: 16
    }, this);
  }
  if (isModerator && (view === "addpage" || !pageId)) {
    return /* @__PURE__ */ jsxDEV(AddPage, { tools, onAdd: onAddPage }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 304,
      columnNumber: 16
    }, this);
  }
  if (!pageId || locked) {
    let message = pages.length ? s.please_select_a_page : s.no_pages_header;
    if (locked) {
      message = deleted ? s.pagedeleted : s.pagelocked;
    }
    return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-s", children: /* @__PURE__ */ jsxDEV("h4", { children: message }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 313,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 312,
      columnNumber: 13
    }, this);
  }
  if (!toolprops) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 318,
      columnNumber: 16
    }, this);
  }
  const { components } = toolprops.page;
  let specifier = components.content;
  if (view === "results" && components.results) {
    specifier = components.results;
  } else if (view === "overview" && isModerator && components.overview) {
    specifier = components.overview;
  }
  return /* @__PURE__ */ jsxDEV(ErrorBoundary, { resetKey: `${specifier}-${pageId}`, children: /* @__PURE__ */ jsxDEV(ToolComponent, { specifier, ...toolprops }, `${specifier}-${pageId}`, false, {
    fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
    lineNumber: 329,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
    lineNumber: 328,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
function SettingsToggle({ open, onToggle }) {
  const s = useStrings("core", ["settings", "showsettings", "hidesettings"]);
  const title = open ? s.hidesettings : s.showsettings;
  return /* @__PURE__ */ jsxDEV(
    "button",
    {
      type: "button",
      className: "mootimeter-settings-toggle",
      title,
      "aria-label": title,
      "aria-expanded": open,
      "aria-controls": "mootimeter-col-settings",
      onClick: onToggle,
      children: [
        /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-gear", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
          lineNumber: 359,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "mootimeter-settings-toggle-label", children: s.settings }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
          lineNumber: 360,
          columnNumber: 13
        }, this),
        /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${open ? "fa-angle-double-left" : "fa-angle-double-right"}`, "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
          lineNumber: 361,
          columnNumber: 13
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 350,
      columnNumber: 9
    },
    this
  );
}
__name(SettingsToggle, "SettingsToggle");
function App(props) {
  const { cmId, isModerator } = props;
  const [pages, setPages] = useState(null);
  const [tools, setTools] = useState([]);
  const [isEditing, setIsEditing] = useState(props.isEditing);
  const [pageId, setPageId] = useState(props.pageId);
  const [view, setView] = useState(props.view);
  const [fullscreen, setFullscreen] = useState(props.fullscreen);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [localVersion, setLocalVersion] = useState(0);
  const [pagesReload, setPagesReload] = useState(0);
  const [deletedPageId, setDeletedPageId] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const focusHeading = useRef(false);
  const a = useStrings("mod_mootimeter", [
    "announce_pagesadded",
    "announce_resultspublished",
    "announce_submissionclosed",
    "announce_submissionopened"
  ]);
  const navigated = useRef(false);
  const refresh = useCallback(() => setLocalVersion((version) => version + 1), []);
  const reloadPages = useCallback(() => setPagesReload((count) => count + 1), []);
  useEffect(() => {
    preloadErrorHandling().catch(displayError);
    preloadStrings("mod_mootimeter", ["loading", "pagelocked", "pagedeleted", "please_select_a_page"]).catch(displayError);
  }, []);
  useEffect(() => {
    updateUrl(pageId, view, fullscreen, navigated.current);
    navigated.current = false;
  }, [pageId, view, fullscreen]);
  useEffect(() => {
    const listener = /* @__PURE__ */ __name(() => {
      const target = readUrl();
      setPageId(target.pageId);
      setView(target.view);
    }, "listener");
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  }, []);
  useEffect(() => {
    const listener = /* @__PURE__ */ __name((e) => {
      e.preventDefault();
      setIsEditing(Boolean(e.detail?.editMode));
    }, "listener");
    document.addEventListener(EDIT_MODE_SET_EVENT, listener);
    return () => document.removeEventListener(EDIT_MODE_SET_EVENT, listener);
  }, []);
  useEffect(() => {
    document.addEventListener(PAGE_CHANGED_EVENT, refresh);
    return () => document.removeEventListener(PAGE_CHANGED_EVENT, refresh);
  }, [refresh]);
  const [groupId, setGroupId] = useGroup(props);
  const { updates, serverOffset } = useUpdates(cmId, pageId, groupId, props.refreshInterval);
  const polled = updates.pageId !== null;
  const ready = updates.pageId === pageId;
  useEffect(() => {
    if (!polled) {
      return void 0;
    }
    let active = true;
    getAll("mod_mootimeter", `/instances/${cmId}/pages?sort=number`).then((list) => active && setPages((old) => {
      if (!isModerator && old && list.length > old.length) {
        setAnnouncement(a.announce_pagesadded);
      }
      return list;
    })).catch(displayError);
    return () => {
      active = false;
    };
  }, [cmId, polled, updates.pageList, pagesReload]);
  useEffect(() => {
    if (isModerator) {
      getAll("mod_mootimeter", "/tools?sort=name").then(setTools).catch(displayError);
    }
  }, [isModerator]);
  useEffect(() => {
    if (!pages) {
      return;
    }
    if (isModerator && pageId && !pages.some((p) => p.id === pageId)) {
      setPageId(pages.length ? pages[0].id : 0);
      setView("question");
    } else if (!pageId && pages.length === 1 && view !== "addpage") {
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
  useEffect(() => {
    if (!page || isModerator || !page.countdownArmed) {
      return void 0;
    }
    let active = true;
    let timer;
    const register = /* @__PURE__ */ __name((attempt) => {
      post("mod_mootimeter", `/pages/${page.id}/views`).then(() => active && refresh()).catch((error) => {
        if (!active) {
          return;
        }
        const transient = !(error instanceof ApiError) || [STATUS_NO_RESPONSE, 409].includes(error.status);
        if (transient) {
          const delay = Math.min(MAX_BACKOFF_INTERVAL, 1e3 * 2 ** attempt);
          timer = window.setTimeout(() => register(attempt + 1), delay);
        } else {
          displayError(error);
        }
      });
    }, "register");
    register(0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page?.id, page?.countdownArmed]);
  const previous = useRef(null);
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
  useEffect(() => {
    if (!page || !focusHeading.current) {
      return void 0;
    }
    focusHeading.current = false;
    let attempts = 0;
    const timer = window.setInterval(() => {
      const heading = document.querySelector("#mootimeter-pagecontent h4");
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
  const selectPage = /* @__PURE__ */ __name((id) => {
    focusHeading.current = id !== pageId;
    navigated.current = id !== pageId || view !== "question";
    setPageId(id);
    setView("question");
  }, "selectPage");
  const selectView = /* @__PURE__ */ __name((selected) => {
    navigated.current = selected !== view;
    setView(selected);
  }, "selectView");
  const adding = useRef(false);
  const addPage = /* @__PURE__ */ __name(async (tool) => {
    if (adding.current) {
      return;
    }
    adding.current = true;
    try {
      const created = await post("mod_mootimeter", `/instances/${cmId}/pages`, { tool });
      setPages(await getAll("mod_mootimeter", `/instances/${cmId}/pages?sort=number`));
      if (!isEditing) {
        enableEditMode();
        setIsEditing(true);
      }
      setPageId(created.id);
      setView("question");
    } catch (error) {
      displayError(error);
    } finally {
      adding.current = false;
    }
  }, "addPage");
  const movePage = /* @__PURE__ */ __name((id, position) => {
    if (pages) {
      const reordered = pages.filter((p) => p.id !== id);
      reordered.splice(position, 0, pages.find((p) => p.id === id));
      setPages(reordered.map((p, index) => ({ ...p, number: index + 1 })));
    }
    patch("mod_mootimeter", `/pages/${id}`, { position }).catch(displayError).finally(reloadPages);
  }, "movePage");
  const toggleVisibility = /* @__PURE__ */ __name(async (item) => {
    try {
      const changed = await patch("mod_mootimeter", `/pages/${item.id}`, { visible: !item.visible });
      setPages((old) => old && old.map((p) => p.id === item.id ? { ...p, visible: changed.visible } : p));
      addToast(await getString(changed.visible ? "page_shown" : "page_hidden", "mod_mootimeter", item.number));
      if (item.id === pageId) {
        refresh();
      }
    } catch (error) {
      displayError(error);
    }
  }, "toggleVisibility");
  const currentPage = locked ? null : page;
  const toolprops = currentPage ? {
    page: currentPage,
    isModerator,
    isEditing,
    settingsVersion: `${updates.settings}:${localVersion}`,
    answersVersion: `${updates.answers}:${localVersion}`,
    refresh
  } : null;
  const canSettings = isModerator && toolprops !== null && view !== "addpage";
  const settings = settingsVisibility(canSettings, isEditing, settingsOpen, fullscreen);
  const showContentMenu = toolprops && !(isModerator && view === "addpage");
  return /* @__PURE__ */ jsxDEV(
    "div",
    {
      className: `container-fluid px-0 mootimetercontainer isNotNewPage${fullscreen ? " fullscreen" : ""}`,
      id: "mootimeter-main-container",
      children: /* @__PURE__ */ jsxDEV("div", { className: "row g-0", children: [
        /* @__PURE__ */ jsxDEV("div", { id: "mootimeter-col-left", className: settings.show ? "" : "mootimeter-pagesonly", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "mootimetercol mootimetercolpages", id: "mootimeter-pages-col", children: pages ? /* @__PURE__ */ jsxDEV(
            PageList,
            {
              pages,
              selected: pageId,
              isEditing: isModerator && isEditing,
              onSelect: selectPage,
              onAddPage: () => selectView("addpage"),
              onMove: movePage,
              onToggleVisibility: isModerator ? toggleVisibility : void 0
            },
            void 0,
            false,
            {
              fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
              lineNumber: 645,
              columnNumber: 29
            },
            this
          ) : /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 654,
            columnNumber: 29
          }, this) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 643,
            columnNumber: 21
          }, this),
          settings.show && toolprops && /* @__PURE__ */ jsxDEV("div", { className: "mootimetercol mootimetercoledit", id: "mootimeter-col-settings", "data-mootimeter-editing": true, children: /* @__PURE__ */ jsxDEV(ErrorBoundary, { resetKey: `settings-${pageId}`, children: /* @__PURE__ */ jsxDEV(
            SettingsPanel,
            {
              ...toolprops,
              onDeleted: () => {
                const remaining = (pages ?? []).filter((p) => p.id !== pageId);
                setPages(remaining);
                setPageId(remaining.length ? remaining[0].id : 0);
                setView("question");
                reloadPages();
              }
            },
            `settings-${pageId}`,
            false,
            {
              fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
              lineNumber: 659,
              columnNumber: 33
            },
            this
          ) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 658,
            columnNumber: 29
          }, this) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 657,
            columnNumber: 25
          }, this),
          settings.toggle && /* @__PURE__ */ jsxDEV(SettingsToggle, { open: settingsOpen, onToggle: () => setSettingsOpen(!settingsOpen) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 674,
            columnNumber: 25
          }, this)
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
          lineNumber: 642,
          columnNumber: 17
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "mootimetercol mootimetercolcontent", children: [
          showContentMenu && toolprops && /* @__PURE__ */ jsxDEV(Fragment, { children: [
            /* @__PURE__ */ jsxDEV(
              ContentMenu,
              {
                ...toolprops,
                view,
                fullscreen,
                onView: selectView,
                onFullscreen: setFullscreen
              },
              void 0,
              false,
              {
                fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
                lineNumber: 679,
                columnNumber: 25
              },
              this
            ),
            toolprops.page.supportsAnswers && /* @__PURE__ */ jsxDEV(
              StatusBar,
              {
                page: toolprops.page,
                isModerator,
                serverOffset,
                participation: updates.participation,
                groupMode: props.groupMode,
                groups: props.groups,
                allowAllGroups: props.allowAllGroups,
                onGroup: setGroupId,
                onExpired: refresh
              },
              void 0,
              false,
              {
                fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
                lineNumber: 686,
                columnNumber: 60
              },
              this
            )
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 678,
            columnNumber: 55
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "visually-hidden", "aria-live": "polite", children: announcement }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 698,
            columnNumber: 21
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-content-wrapper", id: "mootimeter-pagecontent", children: /* @__PURE__ */ jsxDEV(
            Content,
            {
              pages,
              tools,
              pageId,
              view,
              isModerator,
              locked,
              deleted: deletedPageId === pageId,
              toolprops,
              onAddPage: addPage
            },
            void 0,
            false,
            {
              fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
              lineNumber: 700,
              columnNumber: 25
            },
            this
          ) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
            lineNumber: 699,
            columnNumber: 21
          }, this)
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
          lineNumber: 677,
          columnNumber: 17
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
        lineNumber: 641,
        columnNumber: 13
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/js/esm/src/app.tsx",
      lineNumber: 637,
      columnNumber: 9
    },
    this
  );
}
__name(App, "App");
export {
  App as default
};
//# sourceMappingURL=app.dev.js.map
