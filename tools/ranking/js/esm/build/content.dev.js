var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Question view of the ranking tool: participants suggest statements in the collection phase and sort or vote them in
 * the ranking phase, moderators manage the statements.
 *
 * @module     mootimetertool_ranking/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { ApiError, post, remove } from "@moodle/lms/mod_mootimeter/lib/api";
import {
  AnonymityHint,
  FormattedHtml,
  Loading,
  Notification,
  QuestionHeader,
  SubmitButton
} from "@moodle/lms/mod_mootimeter/lib/components";
import { useFocusFallback, useResource, useStrings, useSubmission } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { addToast, confirmDelete, displayError, plainText } from "@moodle/lms/mod_mootimeter/lib/moodle";
import Manage, { ManageActions } from "./manage";
import { PhaseToggle } from "./phase";
import Sortable from "./sortable";
import { COMPONENT, fill, MAX_LENGTH } from "./types";
import { isOwnBlocked, VoteButtons, VotesLeft } from "./votes";
const keepOrder = /* @__PURE__ */ __name((current, items) => {
  const byid = new Map(items.map((item) => [item.id, item]));
  const kept = current.filter((item) => byid.has(item.id)).map((item) => byid.get(item.id));
  const keptids = new Set(kept.map((item) => item.id));
  return [...kept, ...items.filter((item) => !keptids.has(item.id))];
}, "keepOrder");
function Collect({ page, data, isModerator, refresh, busy, send }) {
  const s = useStrings(COMPONENT, [
    "suggest",
    "suggestitem",
    "suggestionsleft",
    "noitems",
    "collecting",
    "deleteitem",
    "deleteitem_confirm"
  ]);
  const [text, setText] = useState("");
  const suggest = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (await send(() => post(COMPONENT, `/pages/${page.id}/items`, { text }))) {
      setText("");
      refresh();
    }
  }, "suggest");
  const removeItem = /* @__PURE__ */ __name(async (item) => {
    if (await confirmDelete(s.deleteitem, s.deleteitem_confirm)) {
      remove(COMPONENT, `/pages/${page.id}/items/${item.id}`).then(refresh).catch(displayError);
    }
  }, "removeItem");
  const cansuggest = page.submissionOpen && (data.suggestionsLeft === null || data.suggestionsLeft > 0);
  const list = useFocusFallback(cansuggest);
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV(Notification, { type: "info", icon: "fa-lightbulb", text: s.collecting }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 92,
      columnNumber: 13
    }, this),
    cansuggest && /* @__PURE__ */ jsxDEV("form", { onSubmit: suggest, className: "mootimetertool-ranking-suggest", children: [
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          type: "text",
          className: "mootimeter-input mootimeterfullwidth",
          maxLength: MAX_LENGTH,
          "aria-label": s.suggestitem,
          placeholder: s.suggestitem,
          value: text,
          onChange: (e) => setText(e.target.value)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 95,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(SubmitButton, { label: s.suggest, busy, disabled: !text.trim(), className: "mootimeter-btn" }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 104,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(AnonymityHint, { page, isModerator }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 105,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 94,
      columnNumber: 17
    }, this),
    data.suggestionsLeft !== null && /* @__PURE__ */ jsxDEV("p", { className: "small", "aria-live": "polite", children: fill(s.suggestionsleft, data.suggestionsLeft) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 109,
      columnNumber: 17
    }, this),
    !data.items.length && /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 111,
      columnNumber: 36
    }, this),
    /* @__PURE__ */ jsxDEV("ul", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "suggestions", ref: list, tabIndex: -1, children: data.items.map((item) => /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-ranking-entry", children: [
      /* @__PURE__ */ jsxDEV(FormattedHtml, { html: item.textHtml, className: "mootimetertool-ranking-text" }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 115,
        columnNumber: 25
      }, this),
      item.isOwn && page.submissionOpen && /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "btn btn-link p-1",
          title: s.deleteitem,
          "aria-label": `${s.deleteitem}: ${plainText(item.textHtml)}`,
          onClick: () => removeItem(item),
          children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-trash", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
            lineNumber: 124,
            columnNumber: 33
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 117,
          columnNumber: 29
        },
        this
      )
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 114,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 112,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 91,
    columnNumber: 9
  }, this);
}
__name(Collect, "Collect");
function Rank({ page, data, isModerator, refresh, busy, send }) {
  const s = useStrings(COMPONENT, ["submit", "submitted", "rankinghint", "ranked", "noitems"]);
  const [order, setOrder] = useState(data.items);
  const key = JSON.stringify(data.items.map((item) => [item.id, item.textHtml]));
  const ownkey = JSON.stringify(data.ownRanking);
  useEffect(() => setOrder((current) => keepOrder(current, data.items)), [key]);
  useEffect(() => setOrder(data.items), [ownkey]);
  if (!data.items.length) {
    return /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 151,
      columnNumber: 16
    }, this);
  }
  const submit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (await send(() => post(COMPONENT, `/pages/${page.id}/responses`, { itemIds: order.map((item) => item.id) }))) {
      addToast(s.submitted);
      refresh();
    }
  }, "submit");
  return /* @__PURE__ */ jsxDEV("form", { onSubmit: submit, className: "mootimetertool-ranking", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "small", children: data.ownRanking.length ? s.ranked : s.rankinghint }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 164,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      Sortable,
      {
        items: order,
        keyOf: (item) => item.id,
        labelOf: (item) => plainText(item.textHtml),
        render: (item) => /* @__PURE__ */ jsxDEV(FormattedHtml, { html: item.textHtml }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 169,
          columnNumber: 35
        }, this),
        onChange: setOrder,
        disabled: !page.submissionOpen
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 165,
        columnNumber: 13
      },
      this
    ),
    page.submissionOpen && /* @__PURE__ */ jsxDEV(SubmitButton, { label: s.submit, busy }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 173,
      columnNumber: 37
    }, this),
    /* @__PURE__ */ jsxDEV(AnonymityHint, { page, isModerator }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 174,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 163,
    columnNumber: 9
  }, this);
}
__name(Rank, "Rank");
function Vote(props) {
  const { page, data, isModerator } = props;
  const s = useStrings(COMPONENT, ["votehint", "noitems", "ownitem"]);
  if (!data.items.length) {
    return /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 190,
      columnNumber: 16
    }, this);
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-ranking", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "small", children: s.votehint }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 194,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(AnonymityHint, { page, isModerator }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 195,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(VotesLeft, { data }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 196,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("ul", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "votes", children: data.items.map((item) => /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-ranking-entry", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: [
        /* @__PURE__ */ jsxDEV(FormattedHtml, { html: item.textHtml }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 201,
          columnNumber: 29
        }, this),
        isOwnBlocked(item, data, isModerator) && /* @__PURE__ */ jsxDEV("span", { className: "small d-block", children: s.ownitem }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 202,
          columnNumber: 71
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 200,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV(VoteButtons, { ...props, item }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 204,
        columnNumber: 25
      }, this)
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 199,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 197,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 193,
    columnNumber: 9
  }, this);
}
__name(Vote, "Vote");
function contentOf(props) {
  if (props.isModerator) {
    return /* @__PURE__ */ jsxDEV(Manage, { ...props }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 220,
      columnNumber: 16
    }, this);
  }
  if (props.data.phase === "collect") {
    return /* @__PURE__ */ jsxDEV(Collect, { ...props }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 223,
      columnNumber: 16
    }, this);
  }
  return props.data.method === "votes" ? /* @__PURE__ */ jsxDEV(Vote, { ...props }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 225,
    columnNumber: 44
  }, this) : /* @__PURE__ */ jsxDEV(Rank, { ...props }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 225,
    columnNumber: 66
  }, this);
}
__name(contentOf, "contentOf");
function Content(props) {
  const { page, settingsVersion, answersVersion } = props;
  const live = useRef(true);
  const loadedAnswers = useRef(answersVersion);
  if (live.current) {
    loadedAnswers.current = answersVersion;
  }
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion, loadedAnswers.current]);
  if (data) {
    live.current = props.isModerator || data.method === "votes" && data.showScores;
  }
  const submission = useSubmission(page.submissionOpen, page.closesAt);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 250,
      columnNumber: 16
    }, this);
  }
  const onProblem = /* @__PURE__ */ __name((error) => {
    if (error === null) {
      submission.setProblem("");
    } else if (error instanceof ApiError && [409, 412, 422].includes(error.status)) {
      submission.setProblem(error.message);
    } else {
      displayError(error);
    }
  }, "onProblem");
  const manage = props.isModerator;
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-m mootimetertool-ranking-content", children: [
    /* @__PURE__ */ jsxDEV(QuestionHeader, { page, actions: manage ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(ManageActions, { ...props, data, onProblem }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 269,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(PhaseToggle, { page, data, refresh: props.refresh }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 270,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 268,
      columnNumber: 17
    }, this) : void 0, children: submission.problem && /* @__PURE__ */ jsxDEV(Notification, { type: "warning", icon: "fa-exclamation", text: submission.problem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 273,
      columnNumber: 40
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 267,
      columnNumber: 13
    }, this),
    contentOf({ ...props, data, onProblem, busy: submission.busy, send: submission.run })
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 266,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
