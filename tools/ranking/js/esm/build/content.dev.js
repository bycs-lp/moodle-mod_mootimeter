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
import { useEffect, useState } from "react";
import { ApiError, post, remove } from "@moodle/lms/mod_mootimeter/lib/api";
import { Loading, Notification, QuestionHeader } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { addToast, confirmDelete, displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import Manage, { ManageActions } from "./manage";
import { PhaseToggle } from "./phase";
import Sortable from "./sortable";
import { COMPONENT, fill } from "./types";
import { VoteButtons, VotesLeft } from "./votes";
function Collect({ page, data, refresh, onProblem }) {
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
    try {
      await post(COMPONENT, `/pages/${page.id}/items`, { text });
      setText("");
      onProblem(null);
      refresh();
    } catch (error) {
      onProblem(error);
    }
  }, "suggest");
  const removeItem = /* @__PURE__ */ __name(async (item) => {
    if (await confirmDelete(s.deleteitem, s.deleteitem_confirm)) {
      remove(COMPONENT, `/pages/${page.id}/items/${item.id}`).then(refresh).catch(displayError);
    }
  }, "removeItem");
  const cansuggest = page.submissionOpen && (data.suggestionsLeft === null || data.suggestionsLeft > 0);
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV(Notification, { type: "info", icon: "fa-lightbulb", text: s.collecting }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 74,
      columnNumber: 13
    }, this),
    cansuggest && /* @__PURE__ */ jsxDEV("form", { onSubmit: suggest, className: "mootimetertool-ranking-suggest", children: [
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          type: "text",
          className: "mootimeter-input mootimeterfullwidth",
          maxLength: 255,
          "aria-label": s.suggestitem,
          placeholder: s.suggestitem,
          value: text,
          onChange: (e) => setText(e.target.value)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 77,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("button", { type: "submit", className: "mootimeter-btn", disabled: !text.trim(), children: s.suggest }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 86,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 76,
      columnNumber: 17
    }, this),
    data.suggestionsLeft !== null && /* @__PURE__ */ jsxDEV("p", { className: "small", "aria-live": "polite", children: fill(s.suggestionsleft, data.suggestionsLeft) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 90,
      columnNumber: 17
    }, this),
    !data.items.length && /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 92,
      columnNumber: 36
    }, this),
    /* @__PURE__ */ jsxDEV("ul", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "suggestions", children: data.items.map((item) => /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-ranking-entry", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: item.text }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 96,
        columnNumber: 25
      }, this),
      item.isOwn && page.submissionOpen && /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "btn btn-link p-1",
          title: s.deleteitem,
          "aria-label": `${s.deleteitem}: ${item.text}`,
          onClick: () => removeItem(item),
          children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-trash fa-light", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
            lineNumber: 105,
            columnNumber: 33
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
          lineNumber: 98,
          columnNumber: 29
        },
        this
      )
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 95,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 93,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 73,
    columnNumber: 9
  }, this);
}
__name(Collect, "Collect");
function Rank({ page, data, refresh, onProblem }) {
  const s = useStrings(COMPONENT, ["submit", "submitted", "rankinghint", "ranked", "noitems"]);
  const [order, setOrder] = useState(data.items);
  const key = JSON.stringify(data.items.map((item) => [item.id, item.text]));
  useEffect(() => setOrder(data.items), [key]);
  if (!data.items.length) {
    return /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 129,
      columnNumber: 16
    }, this);
  }
  const submit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    try {
      await post(COMPONENT, `/pages/${page.id}/responses`, { itemIds: order.map((item) => item.id) });
      onProblem(null);
      addToast(s.submitted);
      refresh();
    } catch (error) {
      onProblem(error);
    }
  }, "submit");
  return /* @__PURE__ */ jsxDEV("form", { onSubmit: submit, className: "mootimetertool-ranking", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "small", children: data.ownRanking.length ? s.ranked : s.rankinghint }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 146,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      Sortable,
      {
        items: order,
        keyOf: (item) => item.id,
        labelOf: (item) => item.text,
        render: (item) => item.text,
        onChange: setOrder,
        disabled: !page.submissionOpen
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 147,
        columnNumber: 13
      },
      this
    ),
    page.submissionOpen && /* @__PURE__ */ jsxDEV("button", { type: "submit", className: "mootimeter-btn mootimeter-btn-full", children: s.submit }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 155,
      columnNumber: 37
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 145,
    columnNumber: 9
  }, this);
}
__name(Rank, "Rank");
function Vote(props) {
  const { data } = props;
  const s = useStrings(COMPONENT, ["votehint", "noitems"]);
  if (!data.items.length) {
    return /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 171,
      columnNumber: 16
    }, this);
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-ranking", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "small", children: s.votehint }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 175,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(VotesLeft, { data }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 176,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("ul", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "votes", children: data.items.map((item) => /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-ranking-entry", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: item.text }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 180,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV(VoteButtons, { ...props, item }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 181,
        columnNumber: 25
      }, this)
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 179,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 177,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 174,
    columnNumber: 9
  }, this);
}
__name(Vote, "Vote");
function contentOf(props) {
  if (props.isModerator) {
    return /* @__PURE__ */ jsxDEV(Manage, { ...props }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 197,
      columnNumber: 16
    }, this);
  }
  if (props.data.phase === "collect") {
    return /* @__PURE__ */ jsxDEV(Collect, { ...props }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 200,
      columnNumber: 16
    }, this);
  }
  return props.data.method === "votes" ? /* @__PURE__ */ jsxDEV(Vote, { ...props }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 202,
    columnNumber: 44
  }, this) : /* @__PURE__ */ jsxDEV(Rank, { ...props }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 202,
    columnNumber: 66
  }, this);
}
__name(contentOf, "contentOf");
function Content(props) {
  const { page, settingsVersion, answersVersion } = props;
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion, answersVersion]);
  const [problem, setProblem] = useState("");
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 219,
      columnNumber: 16
    }, this);
  }
  const onProblem = /* @__PURE__ */ __name((error) => {
    if (error === null) {
      setProblem("");
    } else if (error instanceof ApiError && [409, 422].includes(error.status)) {
      setProblem(error.message);
    } else {
      displayError(error);
    }
  }, "onProblem");
  const manage = props.isModerator;
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-m mootimetertool-ranking-content", children: [
    /* @__PURE__ */ jsxDEV(QuestionHeader, { page, actions: manage ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(ManageActions, { ...props, data, onProblem }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 238,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(PhaseToggle, { page, data, refresh: props.refresh }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
        lineNumber: 239,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 237,
      columnNumber: 17
    }, this) : void 0, children: problem && /* @__PURE__ */ jsxDEV(Notification, { type: "warning", icon: "fa-exclamation", text: problem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 242,
      columnNumber: 29
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
      lineNumber: 236,
      columnNumber: 13
    }, this),
    contentOf({ ...props, data, onProblem })
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/content.tsx",
    lineNumber: 235,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
